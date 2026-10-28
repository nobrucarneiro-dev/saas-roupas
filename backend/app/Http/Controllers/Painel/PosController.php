<?php

namespace App\Http\Controllers\Painel;

use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Http\Resources\ProductResource;
use App\Models\Order;
use App\Models\Product;
use App\Services\InventoryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class PosController extends Controller
{
    public function products(Request $request): JsonResponse
    {
        $data = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'barcode' => ['nullable', 'string', 'max:80'],
        ]);

        $products = Product::query()
            ->with('variants')
            ->where('tenant_id', $request->user()->tenant_id)
            ->where('active', true)
            ->where('stock', '>', 0)
            ->when($data['barcode'] ?? null, fn ($query, $barcode) => $query->where('barcode', $barcode))
            ->when($data['search'] ?? null, function ($query, $search) {
                $term = '%'.strtolower(trim($search)).'%';
                $query->where(function ($query) use ($term) {
                    $query->whereRaw('LOWER(name) LIKE ?', [$term])
                        ->orWhereRaw('LOWER(COALESCE(sku, \'\')) LIKE ?', [$term])
                        ->orWhereRaw('LOWER(COALESCE(barcode, \'\')) LIKE ?', [$term]);
                });
            })
            ->orderBy('name')
            ->limit(30)
            ->get();

        return response()->json([
            'data' => ProductResource::collection($products),
            'message' => 'Produtos disponíveis no balcão.',
            'status' => 200,
        ]);
    }

    public function store(Request $request, InventoryService $inventory): JsonResponse
    {
        $data = $request->validate([
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'uuid'],
            'items.*.variant_id' => ['nullable', 'uuid'],
            'items.*.size' => ['nullable', 'string', 'max:50'],
            'items.*.color' => ['nullable', 'string', 'max:80'],
            'items.*.quantity' => ['required', 'integer', 'min:1'],
            'customer_name' => ['nullable', 'string', 'max:255'],
            'customer_phone' => ['nullable', 'string', 'max:30'],
            'payment_method' => ['required', 'string', 'in:cash,pix,credit_card,debit_card,other'],
            'discount' => ['nullable', 'numeric', 'min:0', 'max:999999.99'],
        ]);

        $order = DB::transaction(function () use ($request, $data, $inventory) {
            $lines = $inventory->reserve($request->user()->tenant_id, $data['items']);
            $subtotal = collect($lines)->sum(
                fn (array $line) => (float) $line['product']->price * $line['quantity']
            );
            $discount = round((float) ($data['discount'] ?? 0), 2);

            if ($discount > $subtotal) {
                throw ValidationException::withMessages([
                    'discount' => 'O desconto não pode ser maior que o subtotal.',
                ]);
            }

            $order = Order::create([
                'tenant_id' => $request->user()->tenant_id,
                'customer_name' => trim((string) ($data['customer_name'] ?? '')) ?: 'Cliente balcão',
                'customer_phone' => trim((string) ($data['customer_phone'] ?? '')),
                'status' => 'paid',
                'total' => round($subtotal - $discount, 2),
                'sales_channel' => 'pos',
                'payment_method' => $data['payment_method'],
                'discount' => $discount,
                'paid_at' => now(),
                'source' => 'pos',
            ]);

            foreach ($lines as $line) {
                $order->items()->create([
                    'product_id' => $line['product']->id,
                    'product_variant_id' => $line['variant']?->id,
                    'product_name' => $line['product']->name,
                    'size' => $line['size'],
                    'color' => $line['color'],
                    'price' => $line['product']->price,
                    'quantity' => $line['quantity'],
                ]);
            }

            $order->statusHistory()->create([
                'user_id' => $request->user()->id,
                'from_status' => null,
                'to_status' => 'paid',
                'created_at' => now(),
            ]);

            return $order->load(['items.product', 'statusHistory.user']);
        });

        return response()->json([
            'data' => OrderResource::make($order),
            'message' => 'Venda no balcão finalizada e estoque atualizado.',
            'status' => 201,
        ], 201);
    }
}
