<?php

namespace App\Http\Controllers\Painel;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductEvent;
use App\Models\FunnelEvent;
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
        $pedidosNovos = Order::where('tenant_id', $tenantId)->whereIn('status', ['new', 'pending_payment'])->count();
        $receitaTotal = Order::where('tenant_id', $tenantId)
            ->whereIn('status', ['paid', 'shipped', 'delivered'])
            ->sum('total');

        // Analytics do mês (últimos 30 dias)
        $desde = now()->subDays(30);
        
        $visualizacoesMes = FunnelEvent::where('tenant_id', $tenantId)
            ->whereIn('event', ['store_view', 'product_view'])
            ->where('created_at', '>=', $desde)
            ->count();

        $cliquesWhatsAppMes = FunnelEvent::where('tenant_id', $tenantId)
            ->where('event', 'whatsapp_click')
            ->where('created_at', '>=', $desde)
            ->count();

        $eventCounts = FunnelEvent::query()
            ->where('tenant_id', $tenantId)
            ->where('created_at', '>=', $desde)
            ->select('event', DB::raw('COUNT(*) as total'))
            ->groupBy('event')
            ->pluck('total', 'event');

        $funnel = collect([
            'store_view',
            'product_view',
            'add_to_cart',
            'checkout_start',
            'payment_created',
            'payment_approved',
            'whatsapp_click',
        ])->mapWithKeys(fn (string $event) => [$event => (int) ($eventCounts[$event] ?? 0)]);

        $funnelBySource = FunnelEvent::query()
            ->where('funnel_events.tenant_id', $tenantId)
            ->where('funnel_events.created_at', '>=', $desde)
            ->select('source', 'event', DB::raw('COUNT(*) as total'))
            ->groupBy('source', 'event')
            ->orderBy('source')
            ->get()
            ->map(fn (FunnelEvent $row) => [
                'source' => $row->source ?: 'direct',
                'event' => $row->event,
                'total' => (int) $row->getAttribute('total'),
            ]);

        $funnelByProduct = FunnelEvent::query()
            ->join('products', 'products.id', '=', 'funnel_events.product_id')
            ->where('funnel_events.tenant_id', $tenantId)
            ->where('funnel_events.created_at', '>=', $desde)
            ->select(
                'funnel_events.product_id',
                'products.name as product_name',
                'funnel_events.event',
                DB::raw('COUNT(*) as total')
            )
            ->groupBy('funnel_events.product_id', 'products.name', 'funnel_events.event')
            ->orderBy('products.name')
            ->get()
            ->map(fn (FunnelEvent $row) => [
                'product_id' => $row->product_id,
                'product_name' => $row->getAttribute('product_name'),
                'event' => $row->event,
                'total' => (int) $row->getAttribute('total'),
            ]);

        $topViewed = FunnelEvent::query()
            ->join('products', 'products.id', '=', 'funnel_events.product_id')
            ->where('funnel_events.tenant_id', $tenantId)
            ->where('funnel_events.event', 'product_view')
            ->where('funnel_events.created_at', '>=', $desde)
            ->select('products.id', 'products.name', DB::raw('COUNT(*) as total'))
            ->groupBy('products.id', 'products.name')
            ->orderByDesc('total')->limit(5)->get()
            ->map(fn ($row) => ['product_id' => $row->id, 'product_name' => $row->name, 'total' => (int) $row->total]);

        $topSold = DB::table('order_items')
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->where('orders.tenant_id', $tenantId)
            ->whereIn('orders.status', ['paid', 'shipped', 'delivered'])
            ->where('orders.created_at', '>=', $desde)
            ->select('order_items.product_id', 'order_items.product_name', DB::raw('SUM(order_items.quantity) as total'))
            ->groupBy('order_items.product_id', 'order_items.product_name')
            ->orderByDesc('total')->limit(5)->get()
            ->map(fn ($row) => ['product_id' => $row->product_id, 'product_name' => $row->product_name, 'total' => (int) $row->total]);

        $storeViews = (int) ($funnel['store_view'] ?? 0);
        $addToCart = (int) ($funnel['add_to_cart'] ?? 0);
        $checkoutStarts = (int) ($funnel['checkout_start'] ?? 0);
        $paymentsApproved = (int) ($funnel['payment_approved'] ?? 0);

        return response()->json([
            'data' => [
                'total_produtos' => $totalProdutos,
                'produtos_ativos' => $produtosAtivos,
                'total_pedidos' => $totalPedidos,
                'pedidos_novos' => $pedidosNovos,
                'receita_total' => (float) $receitaTotal,
                'visualizacoes_mes' => $visualizacoesMes,
                'cliques_whatsapp_mes' => $cliquesWhatsAppMes,
                'funil_30_dias' => $funnel,
                'funil_por_origem_30_dias' => $funnelBySource,
                'funil_por_produto_30_dias' => $funnelByProduct,
                'taxas_conversao_30_dias' => [
                    'visita_para_carrinho' => $storeViews > 0 ? round(($addToCart / $storeViews) * 100, 1) : 0,
                    'checkout_para_pagamento' => $checkoutStarts > 0 ? round(($paymentsApproved / $checkoutStarts) * 100, 1) : 0,
                ],
                'mais_vistos_30_dias' => $topViewed,
                'mais_vendidos_30_dias' => $topSold,
            ],
            'message' => 'Métricas do painel carregadas com sucesso.',
            'status' => 200,
        ]);
    }
}
