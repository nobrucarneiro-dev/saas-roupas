<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Product;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Http\JsonResponse;

class MetricasController extends Controller
{
    public function index(): JsonResponse
    {
        $totalTenants    = Tenant::count();
        $tenantsAtivos   = Tenant::where('active', true)->count();
        $tenantsSuspensos = Tenant::where('active', false)->count();

        $totalUsuarios   = User::whereNotNull('tenant_id')->count();
        $totalProdutos   = Product::count();
        $totalPedidos    = Order::count();

        $pedidosPorStatus = Order::selectRaw('status, count(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $receitaTotal = Order::whereIn('status', ['paid', 'shipped', 'delivered'])
            ->sum('total');

        $tenantsRecentes = Tenant::with('activeSubscription')
            ->orderBy('created_at', 'desc')
            ->limit(5)
            ->get()
            ->map(fn (Tenant $t) => [
                'id'     => $t->id,
                'name'   => $t->name,
                'slug'   => $t->slug,
                'active' => $t->active,
                'plano'  => $t->activeSubscription?->plan ?? null,
                'criado_em' => $t->created_at,
            ]);

        return response()->json([
            'data' => [
                'tenants' => [
                    'total'     => $totalTenants,
                    'ativos'    => $tenantsAtivos,
                    'suspensos' => $tenantsSuspensos,
                ],
                'usuarios'  => $totalUsuarios,
                'produtos'   => $totalProdutos,
                'pedidos'    => [
                    'total'      => $totalPedidos,
                    'por_status' => $pedidosPorStatus,
                ],
                'receita_total'    => round((float) $receitaTotal, 2),
                'tenants_recentes' => $tenantsRecentes,
            ],
            'message' => 'Métricas da plataforma obtidas com sucesso.',
            'status'  => 200,
        ]);
    }
}
