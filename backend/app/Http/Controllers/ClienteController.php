<?php

namespace App\Http\Controllers;

use App\Models\Order;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ClienteController extends Controller
{
    /**
     * Listar pedidos do cliente autenticado
     */
    public function pedidos(Request $request): JsonResponse
    {
        $customerPhone = $request->query('phone');
        $customerName = $request->query('name');

        if (!$customerPhone) {
            return response()->json([
                'data' => null,
                'message' => 'Telefone é obrigatório',
                'status' => 422,
            ], 422);
        }

        $pedidos = Order::query()
            ->where('customer_phone', $customerPhone)
            ->when($customerName, fn($q) => $q->where('customer_name', 'ILIKE', "%{$customerName}%"))
            ->with(['items', 'payments' => fn($q) => $q->latest()])
            ->orderBy('created_at', 'desc')
            ->paginate(20);

        return response()->json([
            'data' => $pedidos->items(),
            'meta' => [
                'current_page' => $pedidos->currentPage(),
                'last_page' => $pedidos->lastPage(),
                'per_page' => $pedidos->perPage(),
                'total' => $pedidos->total(),
            ],
            'message' => 'Pedidos carregados com sucesso',
            'status' => 200,
        ]);
    }

    /**
     * Ver detalhes de um pedido específico
     */
    public function pedido(Request $request, string $id): JsonResponse
    {
        $customerPhone = $request->query('phone');

        if (!$customerPhone) {
            return response()->json([
                'data' => null,
                'message' => 'Telefone é obrigatório',
                'status' => 422,
            ], 422);
        }

        $pedido = Order::query()
            ->where('id', $id)
            ->where('customer_phone', $customerPhone)
            ->with(['items', 'payments' => fn($q) => $q->latest(), 'tenant'])
            ->first();

        if (!$pedido) {
            return response()->json([
                'data' => null,
                'message' => 'Pedido não encontrado',
                'status' => 404,
            ], 404);
        }

        return response()->json([
            'data' => [
                'id' => $pedido->id,
                'tenant' => [
                    'name' => $pedido->tenant->name,
                    'slug' => $pedido->tenant->slug,
                    'whatsapp' => $pedido->tenant->whatsapp,
                ],
                'customer_name' => $pedido->customer_name,
                'customer_phone' => $pedido->customer_phone,
                'status' => $pedido->status,
                'total' => (float) $pedido->total,
                'items' => $pedido->items->map(fn($item) => [
                    'id' => $item->id,
                    'product_name' => $item->product_name,
                    'price' => (float) $item->price,
                    'quantity' => $item->quantity,
                ]),
                'payments' => $pedido->payments->map(fn($payment) => [
                    'id' => $payment->id,
                    'status' => $payment->status,
                    'amount' => (float) $payment->amount,
                    'payment_method' => $payment->payment_method,
                    'approved_at' => $payment->approved_at?->toIso8601String(),
                    'created_at' => $payment->created_at->toIso8601String(),
                ]),
                'created_at' => $pedido->created_at->toIso8601String(),
            ],
            'message' => 'Pedido carregado com sucesso',
            'status' => 200,
        ]);
    }
}
