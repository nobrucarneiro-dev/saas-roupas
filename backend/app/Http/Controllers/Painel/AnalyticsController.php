<?php

namespace App\Http\Controllers\Painel;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\ProductEvent;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AnalyticsController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $tenantId = $request->user()->tenant_id;
        $dias     = max(1, min(365, (int) $request->input('dias', 30)));
        $desde    = now()->subDays($dias)->startOfDay();

        // Contagem de eventos por ação no período
        $eventosPorAcao = ProductEvent::where('tenant_id', $tenantId)
            ->where('created_at', '>=', $desde)
            ->selectRaw('action, count(*) as total')
            ->groupBy('action')
            ->pluck('total', 'action');

        $visualizacoes   = (int) ($eventosPorAcao['view'] ?? 0);
        $cliquesWhatsapp = (int) ($eventosPorAcao['whatsapp_click'] ?? 0);
        $checkoutStart   = (int) ($eventosPorAcao['checkout_start'] ?? 0);
        $compras         = (int) ($eventosPorAcao['purchase'] ?? 0);

        $taxaConversao = $visualizacoes > 0
            ? round(($cliquesWhatsapp / $visualizacoes) * 100, 2)
            : 0.0;

        // Pedidos no período
        $pedidosQuery = Order::where('tenant_id', $tenantId)
            ->where('created_at', '>=', $desde);

        $totalPedidos = (clone $pedidosQuery)->count();

        $pedidosPorStatus = (clone $pedidosQuery)
            ->selectRaw('status, count(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $receitaTotal = (clone $pedidosQuery)
            ->whereIn('status', ['paid', 'shipped', 'delivered'])
            ->sum('total');

        // Top 5 produtos mais vistos no período
        $topProdutos = ProductEvent::where('tenant_id', $tenantId)
            ->where('action', 'view')
            ->where('created_at', '>=', $desde)
            ->selectRaw('product_id, count(*) as visualizacoes')
            ->groupBy('product_id')
            ->orderByDesc('visualizacoes')
            ->limit(5)
            ->with('product:id,name,slug,price')
            ->get()
            ->map(fn (ProductEvent $e) => [
                'produto_id'    => $e->product_id,
                'nome'          => $e->product?->name,
                'slug'          => $e->product?->slug,
                'preco'         => $e->product?->price,
                'visualizacoes' => (int) $e->visualizacoes,
            ]);

        return response()->json([
            'data' => [
                'periodo_dias' => $dias,
                'desde'        => $desde->toDateString(),
                'eventos' => [
                    'visualizacoes'    => $visualizacoes,
                    'cliques_whatsapp' => $cliquesWhatsapp,
                    'checkout_start'   => $checkoutStart,
                    'compras'          => $compras,
                    'taxa_conversao'   => $taxaConversao,
                ],
                'pedidos' => [
                    'total'      => $totalPedidos,
                    'por_status' => $pedidosPorStatus,
                ],
                'receita_total'   => round((float) $receitaTotal, 2),
                'top_produtos'    => $topProdutos,
            ],
            'message' => 'Métricas obtidas com sucesso.',
            'status'  => 200,
        ]);
    }
}
