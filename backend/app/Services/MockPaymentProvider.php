<?php

namespace App\Services;

use App\Contracts\PaymentProvider;
use App\Models\Order;
use App\Models\Tenant;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class MockPaymentProvider implements PaymentProvider
{
    public function criarPreferencia(Order $order): array
    {
        $mockId      = 'mock_pref_' . Str::uuid();
        $frontendUrl = config('app.frontend_url');

        Log::info('[MockPaymentProvider] criarPreferencia', [
            'order_id' => $order->id,
            'mock_id'  => $mockId,
        ]);

        return [
            'preference_id' => $mockId,
            'checkout_url'  => "{$frontendUrl}/pedido/{$order->id}/sucesso?mock=1",
        ];
    }

    public function getPayment(string $paymentId): array
    {
        Log::info('[MockPaymentProvider] getPayment', ['payment_id' => $paymentId]);

        return [
            'id'                 => $paymentId,
            'status'             => 'approved',
            'status_detail'      => 'accredited',
            'external_reference' => null,
            'transaction_amount' => 0.0,
            'date_approved'      => now()->toIso8601String(),
        ];
    }

    public function criarAssinatura(Tenant $tenant, string $plan): array
    {
        $mockId      = 'mock_sub_' . Str::uuid();
        $frontendUrl = config('app.frontend_url');

        Log::info('[MockPaymentProvider] criarAssinatura', [
            'tenant_id' => $tenant->id,
            'plan'      => $plan,
            'mock_id'   => $mockId,
        ]);

        return [
            'preapproval_id' => $mockId,
            'init_point'     => "{$frontendUrl}/painel/assinatura?mock=1&status=success",
            'status'         => 'authorized',
        ];
    }
}
