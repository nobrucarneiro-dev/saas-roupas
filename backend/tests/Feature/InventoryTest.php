<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\Tenant;
use App\Services\InventoryService;
use App\Contracts\PaymentProvider;
use App\Jobs\ExpirePixPaymentJob;
use App\Models\Payment;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class InventoryTest extends TestCase
{
    use RefreshDatabase;

    public function test_reserva_variacao_e_grava_fotografia_no_pedido(): void
    {
        [$tenant, $product, $variant] = $this->variantFixture(2);

        $response = $this->postJson("/api/{$tenant->slug}/pedidos", [
            'customer_name' => 'Cliente Teste',
            'customer_phone' => '5511999999999',
            'items' => [[
                'product_id' => $product->id,
                'variant_id' => $variant->id,
                'quantity' => 1,
            ]],
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.items.0.size', 'M')
            ->assertJsonPath('data.items.0.color', 'Preta');

        $this->assertDatabaseHas('product_variants', ['id' => $variant->id, 'stock' => 1]);
        $this->assertDatabaseHas('products', ['id' => $product->id, 'stock' => 1]);
        $this->assertDatabaseHas('order_items', [
            'product_variant_id' => $variant->id,
            'size' => 'M',
            'color' => 'Preta',
        ]);
    }

    public function test_pedido_de_whatsapp_reserva_variacao_e_preserva_origem(): void
    {
        [$tenant, $product, $variant] = $this->variantFixture(2);

        $this->postJson("/api/{$tenant->slug}/pedidos", [
            'customer_name' => 'Cliente Instagram',
            'customer_phone' => '5511999999999',
            'tracking_source' => 'instagram.campanha_demo',
            'items' => [[
                'product_id' => $product->id,
                'variant_id' => $variant->id,
                'quantity' => 1,
            ]],
        ])->assertCreated()
            ->assertJsonPath('data.source', 'instagram.campanha_demo')
            ->assertJsonPath('data.items.0.size', 'M')
            ->assertJsonPath('data.items.0.color', 'Preta');

        $this->assertSame(1, $variant->fresh()->stock);
        $this->assertSame(1, $product->fresh()->stock);
    }

    public function test_duas_tentativas_nao_vendem_a_mesma_ultima_unidade(): void
    {
        [$tenant, $product, $variant] = $this->variantFixture(1);
        $payload = [
            'customer_name' => 'Cliente Teste',
            'customer_phone' => '5511999999999',
            'items' => [[
                'product_id' => $product->id,
                'variant_id' => $variant->id,
                'quantity' => 1,
            ]],
        ];

        $this->postJson("/api/{$tenant->slug}/pedidos", $payload)->assertCreated();
        $this->postJson("/api/{$tenant->slug}/pedidos", $payload)->assertUnprocessable();

        $this->assertSame(1, Order::where('tenant_id', $tenant->id)->count());
        $this->assertSame(0, $variant->fresh()->stock);
        $this->assertSame(0, $product->fresh()->stock);
    }

    public function test_peca_unica_nao_aceita_quantidade_maior_que_um(): void
    {
        $tenant = Tenant::factory()->create(['slug' => 'loja-peca-unica']);
        $product = Product::create([
            'tenant_id' => $tenant->id,
            'name' => 'Vestido exclusivo',
            'slug' => 'vestido-exclusivo',
            'price' => 199.90,
            'inventory_type' => 'unique',
            'stock' => 1,
            'active' => true,
        ]);

        $this->postJson("/api/{$tenant->slug}/pedidos", [
            'customer_name' => 'Cliente Teste',
            'customer_phone' => '5511999999999',
            'items' => [['product_id' => $product->id, 'quantity' => 2]],
        ])->assertUnprocessable();

        $this->assertSame(1, $product->fresh()->stock);
        $this->assertDatabaseCount('orders', 0);
    }

    public function test_devolucao_de_estoque_e_idempotente(): void
    {
        [$tenant, $product, $variant] = $this->variantFixture(1);
        $response = $this->postJson("/api/{$tenant->slug}/pedidos", [
            'customer_name' => 'Cliente Teste',
            'customer_phone' => '5511999999999',
            'items' => [[
                'product_id' => $product->id,
                'variant_id' => $variant->id,
                'quantity' => 1,
            ]],
        ])->assertCreated();

        $inventory = app(InventoryService::class);
        $this->assertTrue($inventory->release($response->json('data.id')));
        $this->assertFalse($inventory->release($response->json('data.id')));

        $this->assertSame(1, $product->fresh()->stock);
        $this->assertSame(1, $variant->fresh()->stock);
    }

    public function test_pix_expirado_libera_a_reserva_de_estoque(): void
    {
        [$tenant, $product, $variant] = $this->variantFixture(1);
        $response = $this->postJson("/api/{$tenant->slug}/pedidos", [
            'customer_name' => 'Cliente Teste',
            'customer_phone' => '5511999999999',
            'items' => [[
                'product_id' => $product->id,
                'variant_id' => $variant->id,
                'quantity' => 1,
            ]],
        ])->assertCreated();
        $payment = Payment::create([
            'order_id' => $response->json('data.id'),
            'mp_payment_id' => 'pix-expirado-1',
            'status' => 'pending',
            'amount' => $product->price,
            'payment_method' => 'pix',
            'expires_at' => now()->subMinute(),
        ]);
        $provider = \Mockery::mock(PaymentProvider::class);
        $provider->shouldReceive('getPayment')->once()->with('pix-expirado-1')->andReturn(['status' => 'pending']);

        (new ExpirePixPaymentJob($payment->id))->handle($provider, app(InventoryService::class));

        $this->assertSame('cancelled', $payment->fresh()->status);
        $this->assertSame(1, $product->fresh()->stock);
        $this->assertSame(1, $variant->fresh()->stock);
    }

    private function variantFixture(int $stock): array
    {
        $tenant = Tenant::factory()->create(['slug' => 'loja-variacoes']);
        $product = Product::create([
            'tenant_id' => $tenant->id,
            'name' => 'Camiseta grade',
            'slug' => 'camiseta-grade',
            'price' => 89.90,
            'inventory_type' => 'variants',
            'sizes' => ['M'],
            'stock' => $stock,
            'active' => true,
        ]);
        $variant = ProductVariant::create([
            'tenant_id' => $tenant->id,
            'product_id' => $product->id,
            'size' => 'M',
            'color' => 'Preta',
            'variant_key' => ProductVariant::makeKey('M', 'Preta'),
            'stock' => $stock,
            'active' => true,
        ]);

        return [$tenant, $product, $variant];
    }
}
