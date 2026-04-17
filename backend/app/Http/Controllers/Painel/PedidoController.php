<?php

namespace App\Http\Controllers\Painel;

use App\Http\Controllers\Controller;
use App\Http\Requests\Painel\UpdatePedidoStatusRequest;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PedidoController extends Controller
{
    public function show(Request $request, string $id): JsonResponse
    {
        $pedido = Order::with(['items.product'])->findOrFail($id);

        return response()->json([
            'data'    => OrderResource::make($pedido),
            'message' => 'Pedido carregado com sucesso.',
            'status'  => 200,
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $query = Order::with(['items'])
            ->orderBy('created_at', 'desc');

        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        $pedidos = $query->paginate(20);

        return response()->json([
            'data'    => OrderResource::collection($pedidos->items()),
            'meta'    => [
                'current_page' => $pedidos->currentPage(),
                'last_page'    => $pedidos->lastPage(),
                'per_page'     => $pedidos->perPage(),
                'total'        => $pedidos->total(),
            ],
            'message' => 'Pedidos carregados com sucesso.',
            'status'  => 200,
        ]);
    }

    public function updateStatus(UpdatePedidoStatusRequest $request, string $id): JsonResponse
    {
        $pedido = Order::findOrFail($id);
        $pedido->update(['status' => $request->input('status')]);

        return response()->json([
            'data'    => OrderResource::make($pedido->fresh(['items'])),
            'message' => 'Status do pedido atualizado com sucesso.',
            'status'  => 200,
        ]);
    }
}
