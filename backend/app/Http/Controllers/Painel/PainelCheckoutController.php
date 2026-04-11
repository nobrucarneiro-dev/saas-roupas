<?php

namespace App\Http\Controllers\Painel;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Services\MercadoPagoService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class PainelCheckoutController extends Controller
{
    public function __construct(
        private MercadoPagoService $mercadoPagoService
    ) {}

    /**
     * Cria um checkout do Mercado Pago para o pedido
     *
     * @param Request $request
     * @param string $id
     * @return JsonResponse
     */
    public function store(Request $request, string $id): JsonResponse
    {
        try {
            // Verificar se o tenant tem plano Plus
            $user = $request->user();
            $tenant = $user->tenant;

            if (!$tenant) {
                return response()->json([
                    'message' => 'Tenant não encontrado.',
                    'status'  => 404,
                ], 404);
            }

            $subscription = $tenant->activeSubscription;

            if (!$subscription || $subscription->plan !== 'plus') {
                return response()->json([
                    'message' => 'Esta funcionalidade está disponível apenas para o plano Plus.',
                    'status'  => 403,
                ], 403);
            }

            // Buscar o pedido do tenant
            $order = Order::where('tenant_id', $tenant->id)
                ->where('id', $id)
                ->firstOrFail();

            // Criar preferência no Mercado Pago
            $checkout = $this->mercadoPagoService->criarPreferencia($order);

            return response()->json([
                'data'    => [
                    'preference_id' => $checkout['preference_id'],
                    'checkout_url'  => $checkout['checkout_url'],
                ],
                'message' => 'Checkout criado com sucesso.',
                'status'  => 200,
            ]);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'message' => 'Pedido não encontrado.',
                'status'  => 404,
            ], 404);

        } catch (\MercadoPago\Exceptions\MPApiException $e) {
            Log::error('Erro ao criar checkout Mercado Pago', [
                'order_id' => $id,
                'error'    => $e->getMessage(),
                'response' => $e->getApiResponse(),
            ]);

            return response()->json([
                'message' => 'Erro ao criar checkout no Mercado Pago.',
                'status'  => 500,
            ], 500);

        } catch (\Exception $e) {
            Log::error('Erro inesperado ao criar checkout', [
                'order_id' => $id,
                'error'    => $e->getMessage(),
            ]);

            return response()->json([
                'message' => 'Erro ao processar checkout.',
                'status'  => 500,
            ], 500);
        }
    }
}
