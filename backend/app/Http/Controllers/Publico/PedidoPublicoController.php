<?php

namespace App\Http\Controllers\Publico;

use App\Http\Controllers\Controller;
use App\Http\Requests\Publico\StorePedidoPublicoRequest;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Models\Product;
use App\Models\Tenant;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class PedidoPublicoController extends Controller
{
    public function store(StorePedidoPublicoRequest $request, string $slug): JsonResponse
    {
        $tenant = Tenant::where('slug', $slug)->first();

        if (! $tenant || ! $tenant->isActive()) {
            return response()->json([
                'data'    => null,
                'message' => 'Loja não encontrada.',
                'status'  => 404,
            ], 404);
        }

        $productIds = collect($request->items)->pluck('product_id');

        $products = Product::where('tenant_id', $tenant->id)
            ->where('active', true)
            ->whereIn('id', $productIds)
            ->get()
            ->keyBy('id');

        $missingIds = $productIds->diff($products->keys());

        if ($missingIds->isNotEmpty()) {
            return response()->json([
                'data'    => null,
                'message' => 'Um ou mais produtos não foram encontrados ou não estão disponíveis nesta loja.',
                'status'  => 422,
            ], 422);
        }

        $order = DB::transaction(function () use ($request, $tenant, $products) {
            $total = collect($request->items)->reduce(function (float $carry, array $item) use ($products) {
                $product = $products->get($item['product_id']);

                return $carry + ((float) $product->price * $item['quantity']);
            }, 0.0);

            $order = Order::create([
                'tenant_id'      => $tenant->id,
                'customer_name'  => $request->customer_name,
                'customer_phone' => $request->customer_phone,
                'status'         => 'new',
                'total'          => $total,
            ]);

            foreach ($request->items as $item) {
                $product = $products->get($item['product_id']);

                $order->items()->create([
                    'product_id' => $product->id,
                    'price'      => $product->price,
                    'quantity'   => $item['quantity'],
                ]);
            }

            $order->load('items.product');

            return $order;
        });

        $whatsappUrl = $this->buildWhatsAppUrl($tenant, $order->items, $slug);

        return response()->json([
            'data'          => OrderResource::make($order),
            'whatsapp_url'  => $whatsappUrl,
            'message'       => 'Pedido registrado com sucesso.',
            'status'        => 201,
        ], 201);
    }

    private function buildWhatsAppUrl(Tenant $tenant, $items, string $slug): string
    {
        $lines = ["Olá! Gostaria de fazer um pedido:\n"];

        foreach ($items as $item) {
            $product     = $item->product;
            $nomeProduto = $product?->name ?? "Produto #{$item->product_id}";
            $preco       = number_format((float) $item->price, 2, ',', '.');
            $subtotal    = number_format((float) $item->price * $item->quantity, 2, ',', '.');

            $lines[] = "*{$nomeProduto}*";
            $lines[] = "Qtd: {$item->quantity} × R\$ {$preco} = R\$ {$subtotal}";

            if ($product?->slug) {
                $appUrl   = rtrim(config('app.url'), '/');
                $lines[] = "{$appUrl}/api/{$slug}/produtos/{$product->slug}";
            }

            $lines[] = '';
        }

        $total       = number_format((float) $items->sum(fn ($i) => (float) $i->price * $i->quantity), 2, ',', '.');
        $lines[]     = "Total: R\$ {$total}";
        $lines[]     = "\nPoderia confirmar meu pedido?";

        $mensagem = implode("\n", $lines);

        return 'https://wa.me/' . $tenant->whatsapp . '?text=' . rawurlencode($mensagem);
    }
}
