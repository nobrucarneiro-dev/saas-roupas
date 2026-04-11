<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use App\Services\MercadoPagoService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class CheckoutTest extends TestCase
{
    use RefreshDatabase;

    private Tenant $tenantPlus;
    private Tenant $tenantBasic;
    private User $userPlus;
    private User $userBasic;
    private Product $produto;
    private Order $pedido;

    protected function setUp(): void
    {
        parent::setUp();

        // Criar tenant com plano Plus
        $this->tenantPlus = Tenant::create([
            'id' => Str::uuid()->toString(),
            'name' => 'Loja Plus',
            'slug' => 'loja-plus',
            'whatsapp' => '5511999999999',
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

        // Criar tenant com plano Basic
        $this->tenantBasic = Tenant::create([
            'id' => Str::uuid()->toString(),
            'name' => 'Loja Basic',
            'slug' => 'loja-basic',
            'whatsapp' => '5511988888888',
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

        // Criar produto
        $this->produto = Product::create([
            'id' => Str::uuid()->toString(),
            'tenant_id' => $this->tenantPlus->id,
            'name' => 'Camiseta Teste',
            'slug' => 'camiseta-teste',
            'price' => 5000,
            'description' => 'Descrição teste',
            'active' => true,
        ]);

        // Criar pedido
        $this->pedido = Order::create([
            'id' => Str::uuid()->toString(),
            'tenant_id' => $this->tenantPlus->id,
            'customer_name' => 'Cliente Teste',
            'customer_phone' => '11987654321',
            'customer_address' => 'Rua Teste, 123',
            'status' => 'new',
            'total' => 5000,
        ]);

        OrderItem::create([
            'id' => Str::uuid()->toString(),
            'order_id' => $this->pedido->id,
            'product_id' => $this->produto->id,
            'product_name' => $this->produto->name,
            'price' => $this->produto->price,
            'quantity' => 1,
        ]);
    }

    public function test_tenant_plus_pode_criar_checkout()
    {
        // Mock do MercadoPagoService
        $mockService = $this->mock(MercadoPagoService::class);
        $mockService->shouldReceive('criarPreferencia')
            ->once()
            ->with(\Mockery::type(Order::class))
            ->andReturn([
                'preference_id' => 'mp_preference_123',
                'checkout_url' => 'https://mercadopago.com.br/checkout/123',
            ]);

        $response = $this->actingAs($this->userPlus, 'sanctum')
            ->postJson("/api/painel/pedidos/{$this->pedido->id}/checkout");

        $response->assertStatus(200)
            ->assertJson([
                'data' => [
                    'preference_id' => 'mp_preference_123',
                    'checkout_url' => 'https://mercadopago.com.br/checkout/123',
                ],
                'message' => 'Checkout criado com sucesso.',
                'status' => 200,
            ]);
    }

    public function test_tenant_basic_nao_pode_criar_checkout()
    {
        // Criar pedido para tenant basic
        $pedidoBasic = Order::create([
            'id' => Str::uuid()->toString(),
            'tenant_id' => $this->tenantBasic->id,
            'customer_name' => 'Cliente Basic',
            'customer_phone' => '11987654321',
            'customer_address' => 'Rua Basic, 456',
            'status' => 'new',
            'total' => 3000,
        ]);

        $response = $this->actingAs($this->userBasic, 'sanctum')
            ->postJson("/api/painel/pedidos/{$pedidoBasic->id}/checkout");

        $response->assertStatus(403)
            ->assertJson([
                'message' => 'Esta funcionalidade está disponível apenas para o plano Plus.',
                'status' => 403,
            ]);
    }

    public function test_pedido_nao_encontrado_retorna_404()
    {
        $pedidoInexistente = Str::uuid()->toString();

        $response = $this->actingAs($this->userPlus, 'sanctum')
            ->postJson("/api/painel/pedidos/{$pedidoInexistente}/checkout");

        $response->assertStatus(404)
            ->assertJson([
                'message' => 'Pedido não encontrado.',
                'status' => 404,
            ]);
    }

    public function test_tenant_sem_assinatura_nao_pode_criar_checkout()
    {
        // Criar tenant sem assinatura
        $tenantSemAssinatura = Tenant::create([
            'id' => Str::uuid()->toString(),
            'name' => 'Loja Sem Plano',
            'slug' => 'loja-sem-plano',
            'whatsapp' => '5511977777777',
        ]);

        $userSemPlano = User::create([
            'id' => Str::uuid()->toString(),
            'tenant_id' => $tenantSemAssinatura->id,
            'name' => 'User Sem Plano',
            'email' => 'sem-plano@example.com',
            'password' => bcrypt('password'),
            'role' => 'tenant_owner',
        ]);

        $pedidoSemPlano = Order::create([
            'id' => Str::uuid()->toString(),
            'tenant_id' => $tenantSemAssinatura->id,
            'customer_name' => 'Cliente Sem Plano',
            'customer_phone' => '11987654321',
            'customer_address' => 'Rua Sem Plano, 789',
            'status' => 'new',
            'total' => 2000,
        ]);

        $response = $this->actingAs($userSemPlano, 'sanctum')
            ->postJson("/api/painel/pedidos/{$pedidoSemPlano->id}/checkout");

        $response->assertStatus(403)
            ->assertJson([
                'message' => 'Esta funcionalidade está disponível apenas para o plano Plus.',
                'status' => 403,
            ]);
    }

    public function test_nao_pode_criar_checkout_de_pedido_de_outro_tenant()
    {
        // User Basic tenta criar checkout de pedido do tenant Plus
        // Mas como o tenant Basic não tem plano Plus, recebe 403 antes de verificar se o pedido existe
        $response = $this->actingAs($this->userBasic, 'sanctum')
            ->postJson("/api/painel/pedidos/{$this->pedido->id}/checkout");

        $response->assertStatus(403);
    }
}
