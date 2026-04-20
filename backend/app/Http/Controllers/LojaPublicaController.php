<?php

namespace App\Http\Controllers;

use App\Http\Requests\Publico\StoreEventoRequest;
use App\Http\Requests\Publico\StorePedidoPublicoRequest;
use App\Jobs\ProcessarEvento;
use App\Models\Order;
use App\Models\Product;
use App\Models\Tenant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class LojaPublicaController extends Controller
{
    public function show(string $slug): JsonResponse
    {
        $tenant = Cache::remember(
            "loja_publica:tenant:{$slug}",
            now()->addMinutes(5),
            fn () => Tenant::where('slug', $slug)->with('subscription')->first()
        );

        if (! $tenant || ! $tenant->active) {
            return response()->json([
                'data' => null,
                'message' => 'Loja não encontrada.',
                'status' => 404,
            ], 404);
        }

        return response()->json([
            'data' => [
                'id' => $tenant->id,
                'name' => $tenant->name,
                'slug' => $tenant->slug,
                'whatsapp' => $tenant->whatsapp,
                'instagram' => $tenant->instagram,
                'logo' => $tenant->logo,
                'active' => $tenant->active,
                'subscription' => $tenant->subscription,
            ],
            'message' => 'Loja encontrada.',
            'status' => 200,
        ]);
    }

    public function produtos(string $slug): JsonResponse
    {
        $tenant = $this->resolveTenant($slug);

        if (! $tenant) {
            return response()->json([
                'data' => null,
                'message' => 'Loja não encontrada.',
                'status' => 404,
            ], 404);
        }

        $produtos = Product::query()
            ->where('tenant_id', $tenant->id)
            ->where('active', true)
            ->orderBy('name')
            ->paginate(20, ['id', 'name', 'slug', 'price', 'images', 'stock']);

        return response()->json([
            'data' => collect($produtos->items())->map(fn (Product $produto) => [
                'id' => $produto->id,
                'name' => $produto->name,
                'slug' => $produto->slug,
                'price' => (float) $produto->price,
                'images' => $produto->images ?? [],
                'stock' => $produto->stock,
            ]),
            'meta' => [
                'current_page' => $produtos->currentPage(),
                'last_page' => $produtos->lastPage(),
                'per_page' => $produtos->perPage(),
                'total' => $produtos->total(),
            ],
            'message' => 'Produtos carregados com sucesso.',
            'status' => 200,
        ]);
    }

    public function produto(Request $request, string $slug, string $produtoSlug): JsonResponse
    {
        $tenant = $this->resolveTenant($slug);

        if (! $tenant) {
            return response()->json([
                'data' => null,
                'message' => 'Loja não encontrada.',
                'status' => 404,
            ], 404);
        }

        $produto = Product::query()
            ->where('tenant_id', $tenant->id)
            ->where('slug', $produtoSlug)
            ->where('active', true)
            ->first();

        if (! $produto) {
            return response()->json([
                'data' => null,
                'message' => 'Produto não encontrado.',
                'status' => 404,
            ], 404);
        }

        $url = $request->url();
        $price = number_format((float) $produto->price, 2, ',', '.');
        $mensagem = "Olá! Tenho interesse no produto:\n\n*{$produto->name}*\nPreço: R$ {$price}\n\n{$url}\n\nPoderia me dar mais informações?";
        $whatsapp = preg_replace('/\D+/', '', (string) $tenant->whatsapp) ?: $tenant->whatsapp;
        $whatsappLink = 'https://wa.me/' . $whatsapp . '?text=' . urlencode($mensagem);

        return response()->json([
            'data' => [
                'id' => $produto->id,
                'name' => $produto->name,
                'slug' => $produto->slug,
                'price' => (float) $produto->price,
                'description' => $produto->description,
                'images' => $produto->images ?? [],
                'sizes' => $produto->sizes ?? [],
                'stock' => $produto->stock,
                'whatsapp_link' => $whatsappLink,
            ],
            'message' => 'Produto carregado com sucesso.',
            'status' => 200,
        ]);
    }

    public function registrarPedido(StorePedidoPublicoRequest $request, string $slug): JsonResponse
    {
        $tenant = $this->resolveTenant($slug);

        if (! $tenant) {
            return response()->json([
                'data' => null,
                'message' => 'Loja não encontrada.',
                'status' => 404,
            ], 404);
        }

        $items = collect($request->validated('items'));
        $productIds = $items->pluck('product_id')->unique()->values();

        $products = Product::query()
            ->where('tenant_id', $tenant->id)
            ->where('active', true)
            ->whereIn('id', $productIds)
            ->get()
            ->keyBy('id');

        if ($products->count() !== $productIds->count()) {
            return response()->json([
                'data' => null,
                'message' => 'Um ou mais produtos não foram encontrados ou estão inativos.',
                'status' => 422,
            ], 422);
        }

        // Validar estoque antes de criar pedido
        foreach ($items as $item) {
            $product = $products->get($item['product_id']);
            if ($product->stock < $item['quantity']) {
                return response()->json([
                    'data' => null,
                    'message' => "O produto \"{$product->name}\" não possui estoque suficiente. Disponível: {$product->stock}.",
                    'status' => 422,
                ], 422);
            }
        }

        $order = DB::transaction(function () use ($request, $tenant, $items, $products) {
            $total = 0.0;

            $order = Order::create([
                'tenant_id' => $tenant->id,
                'customer_name' => $request->validated('customer_name'),
                'customer_phone' => $request->validated('customer_phone'),
                'status' => 'new',
                'total' => 0,
            ]);

            foreach ($items as $item) {
                $product = $products->get($item['product_id']);
                $lineTotal = (float) $product->price * (int) $item['quantity'];
                $total += $lineTotal;

                $order->items()->create([
                    'product_id' => $product->id,
                    'product_name' => $product->name,
                    'price' => $product->price,
                    'quantity' => (int) $item['quantity'],
                ]);

                // Decrementar estoque
                $product->decrement('stock', (int) $item['quantity']);
            }

            $order->update(['total' => $total]);
            $order->load('items');

            return $order;
        });

        return response()->json([
            'data' => [
                'id' => $order->id,
                'tenant_id' => $order->tenant_id,
                'customer_name' => $order->customer_name,
                'customer_phone' => $order->customer_phone,
                'status' => $order->status,
                'total' => (float) $order->total,
                'items' => $order->items->map(fn ($item) => [
                    'id' => $item->id,
                    'product_id' => $item->product_id,
                    'product_name' => $item->product_name,
                    'price' => (float) $item->price,
                    'quantity' => $item->quantity,
                ])->values(),
            ],
            'message' => 'Pedido registrado com sucesso.',
            'status' => 201,
        ], 201);
    }

    public function registrarEvento(StoreEventoRequest $request, string $slug): JsonResponse
    {
        $tenant = $this->resolveTenant($slug);

        if (! $tenant) {
            return response()->json([
                'data' => null,
                'message' => 'Loja não encontrada.',
                'status' => 404,
            ], 404);
        }

        $product = Product::query()
            ->where('tenant_id', $tenant->id)
            ->where('id', $request->validated('product_id'))
            ->where('active', true)
            ->first();

        if (! $product) {
            return response()->json([
                'data' => null,
                'message' => 'Produto não encontrado.',
                'status' => 404,
            ], 404);
        }

        dispatch(new ProcessarEvento($tenant->id, $product->id, $request->validated('action')));

        return response()->json([
            'data' => null,
            'message' => 'Evento registrado.',
            'status' => 202,
        ], 202);
    }

    private function resolveTenant(string $slug): ?Tenant
    {
        $tenant = Tenant::query()
            ->where('slug', $slug)
            ->first();

        if (! $tenant || ! $tenant->active) {
            return null;
        }

        return $tenant;
    }
}
