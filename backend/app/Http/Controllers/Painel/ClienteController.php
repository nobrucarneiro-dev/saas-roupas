<?php

namespace App\Http\Controllers\Painel;

use App\Http\Controllers\Controller;
use App\Models\Order;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ClienteController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Order::query()
            ->whereNotNull('customer_phone')
            ->when($request->filled('search'), function ($query) use ($request) {
                $search = '%'.strtolower(trim($request->input('search'))).'%';
                $query->where(function ($query) use ($search) {
                    $query->whereRaw('LOWER(customer_name) LIKE ?', [$search])
                        ->orWhere('customer_phone', 'like', $search);
                });
            })
            ->select(
                'customer_phone',
                DB::raw('MAX(customer_name) as customer_name'),
                DB::raw('COUNT(*) as orders_count'),
                DB::raw("SUM(CASE WHEN status IN ('paid', 'shipped', 'delivered') THEN total ELSE 0 END) as total_spent"),
                DB::raw('MAX(created_at) as last_order_at')
            )
            ->groupBy('customer_phone')
            ->orderByDesc('last_order_at');

        $customers = $query->paginate(30);

        return response()->json([
            'data' => collect($customers->items())->map(fn ($customer) => [
                'name' => $customer->customer_name,
                'phone' => $customer->customer_phone,
                'orders_count' => (int) $customer->orders_count,
                'total_spent' => (float) $customer->total_spent,
                'last_order_at' => $customer->last_order_at,
            ]),
            'meta' => [
                'current_page' => $customers->currentPage(),
                'last_page' => $customers->lastPage(),
                'per_page' => $customers->perPage(),
                'total' => $customers->total(),
            ],
            'message' => 'Clientes carregados.',
            'status' => 200,
        ]);
    }
}
