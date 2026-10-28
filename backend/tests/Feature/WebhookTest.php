<?php

namespace Tests\Feature;

use App\Jobs\NotificarPagamento;
use App\Jobs\ProcessMercadoPagoWebhookJob;
use App\Contracts\PaymentProvider;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Services\MercadoPagoService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Str;
use Tests\TestCase;

class WebhookTest extends TestCase
{
    use RefreshDatabase;

    private Tenant $tenant;
    private Order $pedido;
    private string $webhookSecret;

    protected function setUp(): void
    {
        parent::setUp();

        // Configurar webhook secret
        $this->webhookSecret = 'webhook_secret_test_12345';
        config(['services.mercadopago.webhook_secret' => $this->webhookSecret]);

        // Criar tenant
        $this->tenant = Tenant::create([
            'id' => Str::uuid()->toString(),
            'name' => 'Loja Teste',
            'slug' => 'loja-teste',
            'whatsapp' => '5511999999999',
        ]);

        Subscription::create([
            'tenant_id' => $this->tenant->id,
            'plan' => 'plus',
            'status' => 'active',
            'expires_at' => now()->addMonth(),
        ]);

        // Criar produto
        $produto = Product::create([
            'id' => Str::uuid()->toString(),
            'tenant_id' => $this->tenant->id,
            'name' => 'Produto Webhook Test',
            'slug' => 'produto-webhook-test',
            'price' => 10000,
            'description' => 'Teste',
            'active' => true,
        ]);

        // Criar pedido
        $this->pedido = Order::create([
            'id' => Str::uuid()->toString(),
            'tenant_id' => $this->tenant->id,
            'customer_name' => 'Cliente Webhook',
            'customer_phone' => '11987654321',
            'customer_address' => 'Rua Webhook, 123',
            'status' => 'new',
            'total' => 10000,
        ]);

        OrderItem::create([
            'id' => Str::uuid()->toString(),
            'order_id' => $this->pedido->id,
            'product_id' => $produto->id,
            'product_name' => $produto->name,
            'price' => $produto->price,
            'quantity' => 1,
        ]);
    }

    public function test_webhook_com_assinatura_valida_processa_pagamento()
    {
        Queue::fake([NotificarPagamento::class]);

        // Mock do MercadoPagoService
        $mockService = $this->mock(PaymentProvider::class);
        $mockService->shouldReceive('getPayment')
            ->once()
            ->with('mp_payment_123')
            ->andReturn([
                'id' => 'mp_payment_123',
                'status' => 'approved',
                'external_reference' => $this->pedido->id,
                'transaction_amount' => 100.00,
                'date_approved' => now()->toISOString(),
            ]);

        $timestamp = time();
        $requestId = 'req_123456';
        $dataId = 'mp_payment_123';

        // Calcular assinatura válida
        $manifest = "id:{$dataId};request-id:{$requestId};ts:{$timestamp};";
        $hash = hash_hmac('sha256', $manifest, $this->webhookSecret);
        $signature = "ts={$timestamp},v1={$hash}";

        $payload = [
            'type' => 'payment',
            'action' => 'payment.updated',
            'data' => [
                'id' => $dataId,
            ],
        ];

        $response = $this->postJson('/api/webhook/mercadopago', $payload, [
            'x-signature' => $signature,
            'x-request-id' => $requestId,
        ]);

        $response->assertStatus(200)
            ->assertJson(['status' => 'ok']);

        // Verificar se o pedido foi atualizado
        $this->pedido->refresh();
        $this->assertEquals('paid', $this->pedido->status);

        // Verificar se o job foi disparado
        Queue::assertPushed(NotificarPagamento::class, function ($job) {
            return $job->orderId === $this->pedido->id;
        });
    }

    public function test_webhook_sem_assinatura_e_rejeitado()
    {
        $payload = [
            'type' => 'payment',
            'action' => 'payment.updated',
            'data' => [
                'id' => 'mp_payment_456',
            ],
        ];

        $response = $this->postJson('/api/webhook/mercadopago', $payload);

        $response->assertStatus(200)
            ->assertJson(['status' => 'ok']);

        // Pedido não deve ser atualizado
        $this->pedido->refresh();
        $this->assertEquals('new', $this->pedido->status);
    }

    public function test_webhook_com_assinatura_invalida_e_rejeitado()
    {
        $timestamp = time();
        $requestId = 'req_invalid';
        $dataId = 'mp_payment_789';

        // Assinatura inválida (hash errado)
        $signature = "ts={$timestamp},v1=hash_invalido_12345";

        $payload = [
            'type' => 'payment',
            'action' => 'payment.updated',
            'data' => [
                'id' => $dataId,
            ],
        ];

        $response = $this->postJson('/api/webhook/mercadopago', $payload, [
            'x-signature' => $signature,
            'x-request-id' => $requestId,
        ]);

        $response->assertStatus(200)
            ->assertJson(['status' => 'ok']);

        // Pedido não deve ser atualizado
        $this->pedido->refresh();
        $this->assertEquals('new', $this->pedido->status);
    }

    public function test_webhook_ignora_pagamento_nao_aprovado()
    {
        Queue::fake([NotificarPagamento::class]);

        // Mock do MercadoPagoService retornando status pending
        $mockService = $this->mock(PaymentProvider::class);
        $mockService->shouldReceive('getPayment')
            ->once()
            ->with('mp_payment_pending')
            ->andReturn([
                'id' => 'mp_payment_pending',
                'status' => 'pending',
                'external_reference' => $this->pedido->id,
                'transaction_amount' => 100.00,
                'date_approved' => null,
            ]);

        $timestamp = time();
        $requestId = 'req_pending';
        $dataId = 'mp_payment_pending';

        $manifest = "id:{$dataId};request-id:{$requestId};ts:{$timestamp};";
        $hash = hash_hmac('sha256', $manifest, $this->webhookSecret);
        $signature = "ts={$timestamp},v1={$hash}";

        $payload = [
            'type' => 'payment',
            'action' => 'payment.updated',
            'data' => [
                'id' => $dataId,
            ],
        ];

        $response = $this->postJson('/api/webhook/mercadopago', $payload, [
            'x-signature' => $signature,
            'x-request-id' => $requestId,
        ]);

        $response->assertStatus(200);

        // Pedido não deve ser atualizado
        $this->pedido->refresh();
        $this->assertEquals('new', $this->pedido->status);

        // Job não deve ser disparado
        Queue::assertNotPushed(NotificarPagamento::class);
    }

    public function test_webhook_subscription_atualiza_assinatura()
    {
        // Criar assinatura pendente
        $subscription = Subscription::create([
            'id' => Str::uuid()->toString(),
            'tenant_id' => $this->tenant->id,
            'plan' => 'plus',
            'mp_preapproval_id' => 'preapproval_123',
            'status' => 'inactive',
            'expires_at' => now()->addMonth(),
        ]);

        // Mock do PreApprovalClient
        $mockPreApproval = \Mockery::mock('overload:' . \MercadoPago\Client\PreApproval\PreApprovalClient::class);
        $mockPreApprovalData = new \stdClass();
        $mockPreApprovalData->id = 'preapproval_123';
        $mockPreApprovalData->status = 'authorized';

        $mockPreApproval->shouldReceive('get')
            ->once()
            ->with('preapproval_123')
            ->andReturn($mockPreApprovalData);

        $payload = [
            'type' => 'subscription_preapproval',
            'action' => 'updated',
            'data' => [
                'id' => 'preapproval_123',
            ],
        ];

        $timestamp = time();
        $requestId = 'req_subscription_123';
        $manifest = "id:preapproval_123;request-id:{$requestId};ts:{$timestamp};";
        $signature = "ts={$timestamp},v1=" . hash_hmac('sha256', $manifest, $this->webhookSecret);

        $response = $this->postJson('/api/webhook/mercadopago/subscription', $payload, [
            'x-signature' => $signature,
            'x-request-id' => $requestId,
        ]);

        $response->assertStatus(200)
            ->assertJson(['status' => 'ok']);

        // Verificar se a assinatura foi atualizada
        $subscription->refresh();
        $this->assertEquals('active', $subscription->status);
    }
}
