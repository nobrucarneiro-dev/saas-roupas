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
use App\Services\InventoryService;

class LojaPublicaController extends Controller
{
    public function show(string $slug): JsonResponse
    {
        \Log::info('LojaPublicaController@show chamado', [
            'slug' => $slug,
            'ip' => request()->ip(),
            'user_agent' => request()->userAgent(),
        ]);

        $tenant = Cache::remember(
            "loja_publica:tenant:{$slug}",
            now()->addMinutes(5),
            fn () => Tenant::where('slug', $slug)->with('subscription')->first()
        );

        if (! $tenant || ! $tenant->active) {
            \Log::warning('Loja não encontrada ou inativa', [
                'slug' => $slug,
                'tenant_found' => $tenant !== null,
                'tenant_active' => $tenant?->active ?? false,
            ]);

            return response()->json([
                'data' => null,
                'message' => 'Loja não encontrada.',
                'status' => 404,
            ], 404);
        }

        \Log::info('Loja encontrada com sucesso', [
            'slug' => $slug,
            'tenant_id' => $tenant->id,
            'tenant_name' => $tenant->name,
        ]);

        return response()->json([
            'data' => [
                'id' => $tenant->id,
                'name' => $tenant->name,
                'slug' => $tenant->slug,
                'whatsapp' => $tenant->whatsapp,
                'instagram' => $tenant->instagram,
                'logo' => $tenant->logo,
                'active' => $tenant->active,
                'business_segment' => $tenant->business_segment ?? 'fashion',
                'subscription' => $tenant->subscription,
                'shipping_pickup_enabled' => (bool) $tenant->shipping_pickup_enabled,
                'shipping_pickup_address' => $tenant->shipping_pickup_address ?? '',
                'shipping_local_enabled' => (bool) $tenant->shipping_local_enabled,
                'shipping_local_fee' => (float) ($tenant->shipping_local_fee ?? 0),
                'shipping_arrange_enabled' => (bool) $tenant->shipping_arrange_enabled,
                'shipping_national_enabled' => (bool) ($tenant->shipping_national_enabled ?? true),
            ],
            'message' => 'Loja encontrada.',
            'status' => 200,
        ]);
    }

    public function produtos(string $slug): JsonResponse
    {
        \Log::info('LojaPublicaController@produtos chamado', ['slug' => $slug]);

        $tenant = $this->resolveTenant($slug);

        if (! $tenant) {
            \Log::warning('Tenant não encontrado em produtos', ['slug' => $slug]);

            return response()->json([
                'data' => null,
                'message' => 'Loja não encontrada.',
                'status' => 404,
            ], 404);
        }

        $produtos = Product::query()->with('variants')
            ->where('tenant_id', $tenant->id)
            ->where('active', true)
            ->orderBy('name')
            ->paginate(20);

        return response()->json([
            'data' => collect($produtos->items())->map(fn (Product $produto) => [
                'id' => $produto->id,
                'name' => $produto->name,
                'slug' => $produto->slug,
                'price' => (float) $produto->price,
                'images' => $produto->images ?? [],
                'stock' => $produto->stock,
                'inventory_type' => $produto->inventory_type ?? 'simple',
                'sku' => $produto->sku,
                'barcode' => $produto->barcode,
                'category' => $produto->category,
                'attributes' => $produto->attributes ?? [],
                'made_to_order' => (bool) $produto->made_to_order,
                'production_days' => $produto->production_days,
                'variants' => $produto->variants->map(fn ($variant) => [
                    'id' => $variant->id,
                    'size' => $variant->size,
                    'color' => $variant->color,
                    'stock' => $variant->stock,
                    'active' => $variant->active,
                ])->values(),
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

        $produto = Product::query()->with('variants')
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
                'inventory_type' => $produto->inventory_type ?? 'simple',
                'sku' => $produto->sku,
                'barcode' => $produto->barcode,
                'category' => $produto->category,
                'attributes' => $produto->attributes ?? [],
                'made_to_order' => (bool) $produto->made_to_order,
                'production_days' => $produto->production_days,
                'variants' => $produto->variants->map(fn ($variant) => [
                    'id' => $variant->id,
                    'size' => $variant->size,
                    'color' => $variant->color,
                    'stock' => $variant->stock,
                    'active' => $variant->active,
                ])->values(),
                'whatsapp_link' => $whatsappLink,
            ],
            'message' => 'Produto carregado com sucesso.',
            'status' => 200,
        ]);
    }

    public function registrarPedido(StorePedidoPublicoRequest $request, string $slug, InventoryService $inventory): JsonResponse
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

        $order = DB::transaction(function () use ($request, $tenant, $items, $inventory) {
            $total = 0.0;
            $lines = $inventory->reserve($tenant->id, $items->all());

            $order = Order::create([
                'tenant_id' => $tenant->id,
                'customer_name' => $request->validated('customer_name'),
                'customer_phone' => $request->validated('customer_phone'),
                'status' => 'new',
                'sales_channel' => 'whatsapp',
                'source' => $request->validated('tracking_source'),
                'total' => 0,
            ]);

            foreach ($lines as $line) {
                $product = $line['product'];
                $lineTotal = (float) $product->price * $line['quantity'];
                $total += $lineTotal;

                $order->items()->create([
                    'product_id' => $product->id,
                    'product_variant_id' => $line['variant']?->id,
                    'product_name' => $product->name,
                    'size' => $line['size'],
                    'color' => $line['color'],
                    'price' => $product->price,
                    'quantity' => $line['quantity'],
                ]);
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
                'source' => $order->source,
                'items' => $order->items->map(fn ($item) => [
                    'id' => $item->id,
                    'product_id' => $item->product_id,
                    'product_name' => $item->product_name,
                    'product_variant_id' => $item->product_variant_id,
                    'size' => $item->size,
                    'color' => $item->color,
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
        \Log::debug('Resolvendo tenant', ['slug' => $slug]);

        $tenant = Tenant::query()
            ->where('slug', $slug)
            ->first();

        if (! $tenant) {
            \Log::warning('Tenant não encontrado no banco', [
                'slug' => $slug,
                'tenants_existentes' => Tenant::pluck('slug')->toArray(),
            ]);
            return null;
        }

        if (! $tenant->active) {
            \Log::warning('Tenant encontrado mas está inativo', [
                'slug' => $slug,
                'tenant_id' => $tenant->id,
            ]);
            return null;
        }

        \Log::debug('Tenant resolvido com sucesso', [
            'slug' => $slug,
            'tenant_id' => $tenant->id,
        ]);

        return $tenant;
    }
}
