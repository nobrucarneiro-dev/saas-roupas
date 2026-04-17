<?php

namespace App\Services;

use App\Contracts\PaymentProvider;
use App\Models\Order;
use App\Models\Tenant;
use MercadoPago\MercadoPagoConfig;
use MercadoPago\Client\Preference\PreferenceClient;
use MercadoPago\Client\Payment\PaymentClient;
use MercadoPago\Client\PreApproval\PreApprovalClient;
use MercadoPago\Exceptions\MPApiException;

class MercadoPagoService implements PaymentProvider
{
    public function __construct()
    {
        MercadoPagoConfig::setAccessToken(config('services.mercadopago.access_token'));
    }

    /**
     * Cria uma preferência de pagamento no Mercado Pago
     *
     * @param Order $order
     * @return array
     * @throws MPApiException
     */
    public function criarPreferencia(Order $order): array
    {
        $order->load('items');

        $items = $order->items->map(function ($item) {
            return [
                'title'       => $item->product_name,
                'unit_price'  => (float) $item->price,
                'quantity'    => $item->quantity,
                'currency_id' => 'BRL',
            ];
        })->toArray();

        $frontendUrl = config('app.frontend_url');
        $backendUrl = config('app.url');

        $preferenceData = [
            'items'            => $items,
            'payer'            => [
                'name'  => $order->customer_name,
                'phone' => [
                    'number' => $order->customer_phone,
                ],
            ],
            'back_urls'        => [
                'success' => "{$frontendUrl}/pedido/{$order->id}/sucesso",
                'failure' => "{$frontendUrl}/pedido/{$order->id}/erro",
                'pending' => "{$frontendUrl}/pedido/{$order->id}/pendente",
            ],
            'notification_url' => "{$backendUrl}/api/webhook/mercadopago",
            'external_reference' => $order->id,
            'auto_return'      => 'approved',
        ];

        $client = new PreferenceClient();
        $preference = $client->create($preferenceData);

        return [
            'preference_id' => $preference->id,
            'checkout_url'  => $preference->init_point,
        ];
    }

    /**
     * Busca informações de um pagamento no Mercado Pago
     *
     * @param string $paymentId
     * @return array
     * @throws MPApiException
     */
    public function getPayment(string $paymentId): array
    {
        $client = new PaymentClient();
        $payment = $client->get($paymentId);

        return [
            'id' => $payment->id,
            'status' => $payment->status,
            'status_detail' => $payment->status_detail,
            'external_reference' => $payment->external_reference,
            'transaction_amount' => $payment->transaction_amount,
            'date_approved' => $payment->date_approved,
        ];
    }

    /**
     * Cria uma assinatura (preapproval) no Mercado Pago
     *
     * @param Tenant $tenant
     * @param string $plan ('basic' ou 'plus')
     * @return array
     * @throws MPApiException
     */
    public function criarAssinatura(Tenant $tenant, string $plan): array
    {
        if ($plan !== 'plus') {
            throw new \InvalidArgumentException('Apenas o plano Plus requer assinatura via Mercado Pago');
        }

        // Valores do plano Plus (ajustar conforme necessário)
        $planConfig = [
            'plus' => [
                'amount' => 49.90, // R$ 49,90/mês
                'frequency' => 1,
                'frequency_type' => 'months',
            ],
        ];

        $config = $planConfig[$plan];
        $frontendUrl = config('app.frontend_url');
        $backendUrl = config('app.url');

        $preapprovalData = [
            'reason' => "Assinatura Plano Plus - {$tenant->name}",
            'auto_recurring' => [
                'frequency' => $config['frequency'],
                'frequency_type' => $config['frequency_type'],
                'transaction_amount' => $config['amount'],
                'currency_id' => 'BRL',
            ],
            'back_url' => "{$frontendUrl}/painel/assinatura?status=success",
            'payer_email' => $tenant->owner->email ?? '',
            'external_reference' => $tenant->id,
            'status' => 'pending',
        ];

        try {
            $client = new PreApprovalClient();
            $preapproval = $client->create($preapprovalData);

            return [
                'preapproval_id' => $preapproval->id,
                'init_point' => $preapproval->init_point,
                'status' => $preapproval->status,
            ];
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Erro ao criar assinatura MP', [
                'tenant_id' => $tenant->id,
                'plan' => $plan,
                'error' => $e->getMessage(),
            ]);
            throw $e;
        }
    }
}
