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
    public function index(Request $request): JsonResponse
    {
        $tenantId = $request->user()->tenant_id;

        $query = Order::where('tenant_id', $tenantId)
            ->with(['items.product'])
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
        $tenantId = $request->user()->tenant_id;

        $pedido = Order::where('tenant_id', $tenantId)->findOrFail($id);
        $pedido->update(['status' => $request->input('status')]);

        return response()->json([
            'data'    => OrderResource::make($pedido->fresh(['items.product'])),
            'message' => 'Status do pedido atualizado com sucesso.',
            'status'  => 200,
        ]);
    }
}
