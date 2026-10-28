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
use Illuminate\Support\Facades\Http;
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
            'stock' => 5,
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
        $response = $this->actingAs($this->userPlus, 'sanctum')
            ->postJson("/api/painel/pedidos/{$this->pedido->id}/checkout");

        $response->assertStatus(200)
            ->assertJsonStructure([
                'data' => ['preference_id', 'checkout_url'],
                'message',
                'status',
            ])
            ->assertJsonPath('message', 'Checkout criado com sucesso.')
            ->assertJsonPath('status', 200);

        $this->assertNotEmpty($response->json('data.preference_id'));
        $this->assertNotEmpty($response->json('data.checkout_url'));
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

    public function test_visitante_pode_iniciar_checkout_sem_criar_conta(): void
    {
        Http::fake([
            'https://api.mercadopago.com/*' => Http::response([
                'id' => 'pref-visitante',
                'init_point' => 'https://mercadopago.test/checkout',
            ], 201),
        ]);
        config(['services.mercadopago.access_token' => 'TEST-token-123']);

        $response = $this->postJson("/api/{$this->tenantPlus->slug}/checkout/criar-preferencia", [
            'items' => [['product_id' => $this->produto->id, 'quantity' => 1]],
            'customer_name' => 'Visitante do Piloto',
            'customer_email' => 'visitante@teste.com',
            'customer_phone' => '5511999999999',
            'shipping_cep' => '01001000',
            'shipping_rua' => 'Praça da Sé',
            'shipping_numero' => '1',
            'shipping_bairro' => 'Sé',
            'shipping_cidade' => 'São Paulo',
            'shipping_estado' => 'SP',
        ]);

        $response->assertOk()
            ->assertJsonPath('data.preference_id', 'pref-visitante');

        $this->assertDatabaseHas('orders', [
            'tenant_id' => $this->tenantPlus->id,
            'customer_id' => null,
            'customer_name' => 'Visitante do Piloto',
        ]);
    }

    public function test_valor_da_entrega_local_e_definido_pela_loja(): void
    {
        Http::fake([
            'https://api.mercadopago.com/*' => Http::response([
                'id' => 'pref-entrega-local',
                'init_point' => 'https://mercadopago.test/checkout',
            ], 201),
        ]);
        config(['services.mercadopago.access_token' => 'TEST-token-123']);
        $this->tenantPlus->update([
            'shipping_local_enabled' => true,
            'shipping_local_fee' => 12.50,
        ]);

        $this->postJson("/api/{$this->tenantPlus->slug}/checkout/criar-preferencia", [
            'items' => [['product_id' => $this->produto->id, 'quantity' => 1]],
            'customer_name' => 'Visitante Local',
            'customer_email' => 'local@teste.com',
            'customer_phone' => '5511999999999',
            'shipping_method' => 'local',
            'shipping_cost' => 0,
            'shipping_cep' => '01001000',
            'shipping_rua' => 'Praça da Sé',
            'shipping_numero' => '1',
            'shipping_bairro' => 'Sé',
            'shipping_cidade' => 'São Paulo',
            'shipping_estado' => 'SP',
        ])->assertOk();

        $this->assertDatabaseHas('orders', [
            'tenant_id' => $this->tenantPlus->id,
            'shipping_method' => 'local',
            'shipping_cost' => 12.50,
            'total' => 5012.50,
        ]);
    }

    public function test_pix_reserva_estoque_e_retorna_qr_code(): void
    {
        Http::fake([
            'https://api.mercadopago.com/v1/payments' => Http::response([
                'id' => 987654321,
                'status' => 'pending',
                'status_detail' => 'pending_waiting_transfer',
                'point_of_interaction' => [
                    'transaction_data' => [
                        'qr_code' => '000201010212pix-copia-e-cola',
                        'qr_code_base64' => 'aW1hZ2Vt',
                        'ticket_url' => 'https://mercadopago.test/pix/987654321',
                    ],
                ],
            ], 201),
        ]);
        config(['services.mercadopago.access_token' => 'TEST-token-123']);

        $response = $this->postJson("/api/{$this->tenantPlus->slug}/checkout/criar-preferencia", [
            'items' => [['product_id' => $this->produto->id, 'quantity' => 1]],
            'payment_method' => 'pix',
            'customer_name' => 'Cliente Pix',
            'customer_email' => 'pix@teste.com',
            'customer_phone' => '5511999999999',
            'shipping_cep' => '01001000',
            'shipping_rua' => 'Praça da Sé',
            'shipping_numero' => '1',
            'shipping_bairro' => 'Sé',
            'shipping_cidade' => 'São Paulo',
            'shipping_estado' => 'SP',
        ]);

        $response->assertOk()
            ->assertJsonPath('data.payment_type', 'pix')
            ->assertJsonPath('data.qr_code', '000201010212pix-copia-e-cola');

        $this->assertSame(4, $this->produto->fresh()->stock);
        $this->assertDatabaseHas('orders', [
            'customer_name' => 'Cliente Pix',
            'status' => 'pending_payment',
        ]);
        $this->assertDatabaseHas('payments', [
            'mp_payment_id' => '987654321',
            'payment_method' => 'pix',
            'status' => 'pending',
        ]);
    }
}
