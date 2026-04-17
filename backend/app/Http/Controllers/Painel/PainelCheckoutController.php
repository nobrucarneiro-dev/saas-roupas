<?php

namespace App\Http\Controllers\Painel;

use App\Contracts\PaymentProvider;
use App\Http\Controllers\Controller;
use App\Models\Order;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class PainelCheckoutController extends Controller
{
    public function __construct(
        private PaymentProvider $paymentProvider
    ) {}

    public function store(Request $request, string $id): JsonResponse
    {
        try {
            $user   = $request->user();
            $tenant = $user->tenant;

            if (!$tenant) {
                return response()->json([
                    'success' => false,
                    'message' => 'Tenant não encontrado.',
                    'status'  => 404,
                ], 404);
            }

            $subscription = $tenant->activeSubscription;

            if (!$subscription || $subscription->plan !== 'plus') {
                return response()->json([
                    'success' => false,
                    'message' => 'Esta funcionalidade está disponível apenas para o plano Plus.',
                    'status'  => 403,
                ], 403);
            }

            $order = Order::findOrFail($id);

            $checkout = $this->paymentProvider->criarPreferencia($order);

            return response()->json([
                'success' => true,
                'data'    => [
                    'preference_id' => $checkout['preference_id'],
                    'checkout_url'  => $checkout['checkout_url'],
                ],
                'message' => 'Checkout criado com sucesso.',
                'status'  => 200,
            ]);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException) {
            return response()->json([
                'success' => false,
                'message' => 'Pedido não encontrado.',
                'status'  => 404,
            ], 404);

        } catch (\Exception $e) {
            Log::error('Erro ao criar checkout', [
                'order_id' => $id,
                'provider' => get_class($this->paymentProvider),
                'error'    => $e->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Erro ao processar checkout.',
                'status'  => 500,
            ], 500);
        }
    }
}
