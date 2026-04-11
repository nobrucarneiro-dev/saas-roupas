<?php

namespace App\Http\Controllers\Painel;

use App\Http\Controllers\Controller;
use App\Http\Resources\SubscriptionResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AssinaturaController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $request->user()->loadMissing('tenant.activeSubscription');

        return response()->json([
            'data'    => SubscriptionResource::make($request->user()->tenant?->activeSubscription),
            'message' => 'Assinatura carregada com sucesso.',
            'status'  => 200,
        ]);
    }

    /**
     * Criar assinatura Plus via Mercado Pago
     */
    public function store(Request $request): JsonResponse
    {
        $tenant = $request->user()->tenant;
        
        if (!$tenant) {
            return response()->json([
                'data' => null,
                'message' => 'Tenant não encontrado',
                'status' => 404,
            ], 404);
        }

        // Verificar se já tem assinatura ativa
        $activeSubscription = $tenant->activeSubscription;
        
        if ($activeSubscription && $activeSubscription->isPlus()) {
            return response()->json([
                'data' => null,
                'message' => 'Você já possui o plano Plus ativo',
                'status' => 422,
            ], 422);
        }

        try {
            $mpService = app(\App\Services\MercadoPagoService::class);
            $result = $mpService->criarAssinatura($tenant, 'plus');

            // Criar registro de assinatura pendente
            $subscription = \App\Models\Subscription::create([
                'tenant_id' => $tenant->id,
                'plan' => 'plus',
                'mp_subscription_id' => $result['preapproval_id'],
                'mp_preapproval_id' => $result['preapproval_id'],
                'status' => 'inactive',
                'expires_at' => now()->addMonth(),
            ]);

            return response()->json([
                'data' => [
                    'subscription_id' => $subscription->id,
                    'mp_preapproval_id' => $result['preapproval_id'],
                    'init_point' => $result['init_point'],
                ],
                'message' => 'Assinatura criada. Redirecione o usuário para o Mercado Pago.',
                'status' => 200,
            ]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Erro ao criar assinatura', [
                'tenant_id' => $tenant->id,
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'data' => null,
                'message' => 'Erro ao criar assinatura: ' . $e->getMessage(),
                'status' => 500,
            ], 500);
        }
    }
}
