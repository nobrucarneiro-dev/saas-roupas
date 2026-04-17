<?php

namespace App\Http\Controllers\Painel;

use App\Contracts\PaymentProvider;
use App\Http\Controllers\Controller;
use App\Http\Resources\SubscriptionResource;
use App\Models\Subscription;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class AssinaturaController extends Controller
{
    public function __construct(
        private PaymentProvider $paymentProvider
    ) {}

    public function show(Request $request): JsonResponse
    {
        $request->user()->loadMissing('tenant.activeSubscription');

        return response()->json([
            'success' => true,
            'data'    => SubscriptionResource::make($request->user()->tenant?->activeSubscription),
            'message' => 'Assinatura carregada com sucesso.',
            'status'  => 200,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $tenant = $request->user()->tenant;

        if (!$tenant) {
            return response()->json([
                'success' => false,
                'message' => 'Tenant não encontrado.',
                'status'  => 404,
            ], 404);
        }

        $activeSubscription = $tenant->activeSubscription;

        if ($activeSubscription && $activeSubscription->isPlus()) {
            return response()->json([
                'success' => false,
                'message' => 'Você já possui o plano Plus ativo.',
                'status'  => 422,
            ], 422);
        }

        try {
            $result = $this->paymentProvider->criarAssinatura($tenant, 'plus');

            $subscription = Subscription::create([
                'tenant_id'          => $tenant->id,
                'plan'               => 'plus',
                'mp_subscription_id' => $result['preapproval_id'],
                'mp_preapproval_id'  => $result['preapproval_id'],
                'status'             => 'inactive',
                'expires_at'         => now()->addMonth(),
            ]);

            return response()->json([
                'success' => true,
                'data'    => [
                    'subscription_id'   => $subscription->id,
                    'mp_preapproval_id' => $result['preapproval_id'],
                    'init_point'        => $result['init_point'],
                ],
                'message' => 'Assinatura criada. Redirecione o usuário para o pagamento.',
                'status'  => 200,
            ]);

        } catch (\Exception $e) {
            Log::error('Erro ao criar assinatura', [
                'tenant_id' => $tenant->id,
                'provider'  => get_class($this->paymentProvider),
                'error'     => $e->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Erro ao criar assinatura.',
                'status'  => 500,
            ], 500);
        }
    }
}
