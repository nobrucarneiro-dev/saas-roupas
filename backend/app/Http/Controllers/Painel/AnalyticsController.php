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
        $desde = now()->subDays(30)->startOfDay();

        // Query 1: Eventos de produtos (views e clicks) - Sem N+1
        $eventosRaw = ProductEvent::select('product_id', 'action', DB::raw('count(*) as total'))
            ->where('tenant_id', $tenantId)
            ->where('created_at', '>=', $desde)
            ->whereIn('action', ['view', 'whatsapp_click'])
            ->groupBy('product_id', 'action')
            ->get();

        // Query 2: Produtos básicos
        $produtos = Product::where('tenant_id', $tenantId)
            ->orderBy('name')
            ->get(['id', 'name', 'slug']);

        // Query 3: Pedidos do dia
        $pedidosHoje = Order::where('tenant_id', $tenantId)
            ->whereDate('created_at', today())
            ->count();

        // Query 4: Pedidos da semana
        $pedidosSemana = Order::where('tenant_id', $tenantId)
            ->whereBetween('created_at', [now()->startOfWeek(), now()->endOfWeek()])
            ->count();

        // Query 5: Pedidos por status - Sem N+1
        $pedidosStatus = Order::select('status', DB::raw('count(*) as total'))
            ->where('tenant_id', $tenantId)
            ->groupBy('status')
            ->get();

        // Montar array de eventos agrupados por produto
        $agrupado = [];
        foreach ($eventosRaw as $evento) {
            $agrupado[$evento->product_id][$evento->action] = (int) $evento->total;
        }

        // Montar array de produtos com métricas
        $produtosData = $produtos->map(function (Product $produto) use ($agrupado) {
            $views = (int) ($agrupado[$produto->id]['view'] ?? 0);
            $clicks = (int) ($agrupado[$produto->id]['whatsapp_click'] ?? 0);
            
            return [
                'product_id'       => $produto->id,
                'product_name'     => $produto->name,
                'views'            => $views,
                'whatsapp_clicks'  => $clicks,
                'taxa_conversao'   => $views > 0 ? round(($clicks / $views) * 100, 2) : 0,
            ];
        })->values();

        // Montar array de pedidos por status
        $porStatus = [
            'new'       => 0,
            'paid'      => 0,
            'shipped'   => 0,
            'delivered' => 0,
        ];

        foreach ($pedidosStatus as $item) {
            if (isset($porStatus[$item->status])) {
                $porStatus[$item->status] = (int) $item->total;
            }
        }

        return response()->json([
            'data' => [
                'produtos' => $produtosData,
                'pedidos'  => [
                    'hoje'       => $pedidosHoje,
                    'semana'     => $pedidosSemana,
                    'por_status' => $porStatus,
                ],
            ],
            'message' => 'Analytics completo carregado com sucesso.',
            'status'  => 200,
        ]);
    }
}
