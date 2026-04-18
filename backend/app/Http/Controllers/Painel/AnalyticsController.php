<?php

namespace App\Http\Controllers\Painel;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductEvent;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AnalyticsController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $tenantId = $request->user()->tenant_id;

        // Produtos
        $totalProdutos = Product::where('tenant_id', $tenantId)->count();
        $produtosAtivos = Product::where('tenant_id', $tenantId)->where('active', true)->count();

        // Pedidos
        $totalPedidos = Order::where('tenant_id', $tenantId)->count();
        $pedidosNovos = Order::where('tenant_id', $tenantId)->where('status', 'new')->count();
        $receitaTotal = Order::where('tenant_id', $tenantId)->sum('total');

        // Analytics do mês (últimos 30 dias)
        $desde = now()->subDays(30);
        
        $visualizacoesMes = ProductEvent::where('tenant_id', $tenantId)
            ->where('action', 'view')
            ->where('created_at', '>=', $desde)
            ->count();

        $cliquesWhatsAppMes = ProductEvent::where('tenant_id', $tenantId)
            ->where('action', 'whatsapp_click')
            ->where('created_at', '>=', $desde)
            ->count();

        return response()->json([
            'data' => [
                'total_produtos' => $totalProdutos,
                'produtos_ativos' => $produtosAtivos,
                'total_pedidos' => $totalPedidos,
                'pedidos_novos' => $pedidosNovos,
                'receita_total' => (float) $receitaTotal,
                'visualizacoes_mes' => $visualizacoesMes,
                'cliques_whatsapp_mes' => $cliquesWhatsAppMes,
            ],
            'message' => 'Métricas do painel carregadas com sucesso.',
            'status' => 200,
        ]);
    }
}
