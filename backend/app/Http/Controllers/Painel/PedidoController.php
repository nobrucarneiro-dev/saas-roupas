<?php

namespace App\Http\Controllers\Painel;

use App\Http\Controllers\Controller;
use App\Http\Requests\Painel\UpdatePedidoStatusRequest;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use App\Services\InventoryService;

class PedidoController extends Controller
{
    public function show(Request $request, string $id): JsonResponse
    {
        $pedido = Order::with(['items.product', 'statusHistory.user'])->findOrFail($id);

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

    public function updateStatus(UpdatePedidoStatusRequest $request, string $id, InventoryService $inventory): JsonResponse
    {
        $pedido = DB::transaction(function () use ($request, $id, $inventory) {
            $pedido = Order::query()->whereKey($id)->lockForUpdate()->firstOrFail();
            $newStatus = $request->input('status');
            if ($newStatus === 'cancelled' && ! in_array($pedido->status, ['new', 'pending_payment'], true)) {
                throw ValidationException::withMessages(['status' => 'Somente pedidos novos ou aguardando pagamento podem ser cancelados sem estorno.']);
            }
            if ($newStatus !== $pedido->status) {
                $previous = $pedido->status;
                $pedido->update(['status' => $newStatus]);
                $pedido->statusHistory()->create([
                    'user_id' => $request->user()->id,
                    'from_status' => $previous,
                    'to_status' => $newStatus,
                    'created_at' => now(),
                ]);
                if ($newStatus === 'cancelled') {
                    $inventory->release($pedido);
                }
            }
            return $pedido;
        });

        return response()->json([
            'data'    => OrderResource::make($pedido->fresh(['items', 'statusHistory.user'])),
            'message' => 'Status do pedido atualizado com sucesso.',
            'status'  => 200,
        ]);
    }
}
