<?php

namespace App\Contracts;

use App\Models\Order;
use App\Models\Tenant;

interface PaymentProvider
{
    /**
     * Cria uma preferência de pagamento para um pedido.
     * Retorna: ['preference_id' => string, 'checkout_url' => string]
     */
    public function criarPreferencia(Order $order): array;

    /**
     * Busca detalhes de um pagamento pelo ID.
     * Retorna: ['id', 'status', 'status_detail', 'external_reference', 'transaction_amount', 'date_approved']
     */
    public function getPayment(string $paymentId): array;

    /**
     * Cria uma assinatura recorrente para um tenant.
     * Retorna: ['preapproval_id' => string, 'init_point' => string, 'status' => string]
     */
    public function criarAssinatura(Tenant $tenant, string $plan): array;
}
