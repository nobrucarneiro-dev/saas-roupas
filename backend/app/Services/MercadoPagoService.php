<?php

namespace App\Services;

use App\Models\Order;
use MercadoPago\MercadoPagoConfig;
use MercadoPago\Client\Preference\PreferenceClient;
use MercadoPago\Client\Payment\PaymentClient;
use MercadoPago\Exceptions\MPApiException;

class MercadoPagoService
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
}
