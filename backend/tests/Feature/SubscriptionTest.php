<?php

namespace Tests\Feature;

use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use App\Services\MercadoPagoService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class SubscriptionTest extends TestCase
{
    use RefreshDatabase;

    private Tenant $tenantBasic;
    private Tenant $tenantPlus;
    private User $userBasic;
    private User $userPlus;

    protected function setUp(): void
    {
        parent::setUp();

        // Criar tenant com plano Basic
        $this->tenantBasic = Tenant::create([
            'id' => Str::uuid()->toString(),
            'name' => 'Loja Basic',
            'slug' => 'loja-basic',
            'whatsapp' => '5511999999999',
        ]);

        Subscription::create([
            'tenant_id' => $this->tenantBasic->id,
            'plan' => 'basic',
            'status' => 'active',
            'expires_at' => now()->addMonth(),
        ]);

        $this->userBasic = User::create([
            'id' => Str::uuid()->toString(),
            'tenant_id' => $this->tenantBasic->id,
            'name' => 'User Basic',
            'email' => 'basic@example.com',
            'password' => bcrypt('password'),
            'role' => 'tenant_owner',
        ]);

        // Criar tenant com plano Plus
        $this->tenantPlus = Tenant::create([
            'id' => Str::uuid()->toString(),
            'name' => 'Loja Plus',
            'slug' => 'loja-plus',
            'whatsapp' => '5511988888888',
        ]);

        Subscription::create([
            'tenant_id' => $this->tenantPlus->id,
            'plan' => 'plus',
            'status' => 'active',
            'expires_at' => now()->addMonth(),
        ]);

        $this->userPlus = User::create([
            'id' => Str::uuid()->toString(),
            'tenant_id' => $this->tenantPlus->id,
            'name' => 'User Plus',
            'email' => 'plus@example.com',
            'password' => bcrypt('password'),
            'role' => 'tenant_owner',
        ]);
    }

    public function test_listar_assinatura_atual()
    {
        $response = $this->actingAs($this->userBasic, 'sanctum')
            ->getJson('/api/painel/assinatura');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'data' => [
                    'id',
                    'plan',
                    'status',
                    'expires_at',
                ],
                'message',
                'status',
            ])
            ->assertJson([
                'data' => [
                    'plan' => 'basic',
                    'status' => 'active',
                ],
            ]);
    }

    public function test_tenant_basic_pode_criar_assinatura_plus()
    {
        // Mock do MercadoPagoService
        $mockService = $this->mock(MercadoPagoService::class);
        $mockService->shouldReceive('criarAssinatura')
            ->once()
            ->with(\Mockery::type(Tenant::class), 'plus')
            ->andReturn([
                'preapproval_id' => 'preapproval_mp_123',
                'init_point' => 'https://mercadopago.com.br/subscription/123',
                'status' => 'pending',
            ]);

        $response = $this->actingAs($this->userBasic, 'sanctum')
            ->postJson('/api/painel/assinatura');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'data' => [
                    'subscription_id',
                    'mp_preapproval_id',
                    'init_point',
                ],
                'message',
                'status',
            ])
            ->assertJson([
                'data' => [
                    'mp_preapproval_id' => 'preapproval_mp_123',
                    'init_point' => 'https://mercadopago.com.br/subscription/123',
                ],
                'message' => 'Assinatura criada. Redirecione o usuário para o Mercado Pago.',
            ]);

        // Verificar se a assinatura foi criada no banco
        $subscription = Subscription::where('tenant_id', $this->tenantBasic->id)
            ->where('plan', 'plus')
            ->first();

        $this->assertNotNull($subscription);
        $this->assertEquals('inactive', $subscription->status);
        $this->assertEquals('preapproval_mp_123', $subscription->mp_preapproval_id);
    }

    public function test_tenant_plus_nao_pode_criar_assinatura_duplicada()
    {
        $response = $this->actingAs($this->userPlus, 'sanctum')
            ->postJson('/api/painel/assinatura');

        $response->assertStatus(422)
            ->assertJson([
                'message' => 'Você já possui o plano Plus ativo',
                'status' => 422,
            ]);
    }

    public function test_usuario_sem_tenant_nao_pode_criar_assinatura()
    {
        $userSemTenant = User::create([
            'id' => Str::uuid()->toString(),
            'tenant_id' => null,
            'name' => 'User Sem Tenant',
            'email' => 'sem-tenant@example.com',
            'password' => bcrypt('password'),
            'role' => 'super_admin',
        ]);

        // Middleware CheckRole bloqueia antes (super_admin não pode acessar /api/painel)
        $response = $this->actingAs($userSemTenant, 'sanctum')
            ->postJson('/api/painel/assinatura');

        $response->assertStatus(403);
    }

    public function test_webhook_ativa_assinatura_quando_mp_confirma()
    {
        // Criar assinatura pendente
        $subscription = Subscription::create([
            'id' => Str::uuid()->toString(),
            'tenant_id' => $this->tenantBasic->id,
            'plan' => 'plus',
            'mp_preapproval_id' => 'preapproval_webhook_test',
            'status' => 'inactive',
            'expires_at' => now()->addMonth(),
        ]);

        // Mock do PreApprovalClient
        $mockPreApproval = \Mockery::mock('overload:' . \MercadoPago\Client\PreApproval\PreApprovalClient::class);
        $mockPreApprovalData = new \stdClass();
        $mockPreApprovalData->id = 'preapproval_webhook_test';
        $mockPreApprovalData->status = 'authorized';

        $mockPreApproval->shouldReceive('get')
            ->once()
            ->with('preapproval_webhook_test')
            ->andReturn($mockPreApprovalData);

        $payload = [
            'type' => 'subscription_preapproval',
            'action' => 'updated',
            'data' => [
                'id' => 'preapproval_webhook_test',
            ],
        ];

        $response = $this->postJson('/api/webhook/mercadopago/subscription', $payload);

        $response->assertStatus(200);

        // Verificar se a assinatura foi ativada
        $subscription->refresh();
        $this->assertEquals('active', $subscription->status);
    }

    public function test_webhook_desativa_assinatura_quando_mp_cancela()
    {
        // Criar assinatura ativa
        $subscription = Subscription::create([
            'id' => Str::uuid()->toString(),
            'tenant_id' => $this->tenantPlus->id,
            'plan' => 'plus',
            'mp_preapproval_id' => 'preapproval_cancel_test',
            'status' => 'active',
            'expires_at' => now()->addMonth(),
        ]);

        // Mock do PreApprovalClient retornando status cancelled
        $mockPreApproval = \Mockery::mock('overload:' . \MercadoPago\Client\PreApproval\PreApprovalClient::class);
        $mockPreApprovalData = new \stdClass();
        $mockPreApprovalData->id = 'preapproval_cancel_test';
        $mockPreApprovalData->status = 'cancelled';

        $mockPreApproval->shouldReceive('get')
            ->once()
            ->with('preapproval_cancel_test')
            ->andReturn($mockPreApprovalData);

        $payload = [
            'type' => 'subscription_preapproval',
            'action' => 'updated',
            'data' => [
                'id' => 'preapproval_cancel_test',
            ],
        ];

        $response = $this->postJson('/api/webhook/mercadopago/subscription', $payload);

        $response->assertStatus(200);

        // Verificar se a assinatura foi desativada
        $subscription->refresh();
        $this->assertEquals('inactive', $subscription->status);
    }

    public function test_metodo_isPlus_funciona_corretamente()
    {
        $subscriptionBasic = Subscription::where('tenant_id', $this->tenantBasic->id)->first();
        $subscriptionPlus = Subscription::where('tenant_id', $this->tenantPlus->id)->first();

        $this->assertFalse($subscriptionBasic->isPlus());
        $this->assertTrue($subscriptionPlus->isPlus());
    }

    public function test_metodo_isBasic_funciona_corretamente()
    {
        $subscriptionBasic = Subscription::where('tenant_id', $this->tenantBasic->id)->first();
        $subscriptionPlus = Subscription::where('tenant_id', $this->tenantPlus->id)->first();

        $this->assertTrue($subscriptionBasic->isBasic());
        $this->assertFalse($subscriptionPlus->isBasic());
    }
}
