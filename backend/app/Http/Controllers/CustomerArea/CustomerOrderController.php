<?php

namespace App\Http\Controllers\CustomerArea;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CustomerOrderController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $customer = $request->user('customer');
        
        $orders = $customer->orders()
            ->with(['items.product'])
            ->orderBy('created_at', 'desc')
            ->paginate(20);

        return response()->json([
            'data' => $orders->items(),
            'meta' => [
                'current_page' => $orders->currentPage(),
                'last_page' => $orders->lastPage(),
                'per_page' => $orders->perPage(),
                'total' => $orders->total(),
            ],
            'message' => 'Pedidos carregados.',
            'status' => 200,
        ]);
    }

    public function show(Request $request, string $id): JsonResponse
    {
        $customer = $request->user('customer');
        
        $order = $customer->orders()
            ->with(['items.product'])
            ->findOrFail($id);

        return response()->json([
            'data' => $order,
            'message' => 'Pedido carregado.',
            'status' => 200,
        ]);
    }
}
