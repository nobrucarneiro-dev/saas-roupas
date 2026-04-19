<?php

namespace App\Http\Controllers\CustomerArea;

use App\Http\Controllers\Controller;
use App\Models\Tenant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CustomerOrderController extends Controller
{
    /**
     * Lista pedidos do cliente autenticado para o tenant atual (escopo por slug).
     * GET /api/{slug}/minha-conta/pedidos
     */
    public function index(Request $request, string $slug): JsonResponse
    {
        $customer = $request->user();
        $tenant   = Tenant::where('slug', $slug)->firstOrFail();

        $orders = $customer->orders()
            ->where('tenant_id', $tenant->id)
            ->with(['items'])
            ->orderBy('created_at', 'desc')
            ->paginate(20);

        return response()->json([
            'data' => $orders->items(),
            'meta' => [
                'current_page' => $orders->currentPage(),
                'last_page'    => $orders->lastPage(),
                'per_page'     => $orders->perPage(),
                'total'        => $orders->total(),
            ],
            'message' => 'Pedidos carregados.',
            'status'  => 200,
        ]);
    }

    /**
     * Exibe um pedido específico do cliente, garantindo que pertence ao tenant atual.
     * GET /api/{slug}/minha-conta/pedidos/{id}
     */
    public function show(Request $request, string $slug, string $id): JsonResponse
    {
        $customer = $request->user();
        $tenant   = Tenant::where('slug', $slug)->firstOrFail();

        $order = $customer->orders()
            ->where('tenant_id', $tenant->id)
            ->with(['items'])
            ->findOrFail($id);

        return response()->json([
            'data'    => $order,
            'message' => 'Pedido carregado.',
            'status'  => 200,
        ]);
    }
}
