<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Product;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CustomerCrmTest extends TestCase
{
    use RefreshDatabase;

    public function test_consolida_historico_por_telefone_sem_somar_cancelamentos(): void
    {
        $tenant = Tenant::factory()->create();
        $owner = User::factory()->create(['tenant_id' => $tenant->id, 'role' => 'tenant_owner']);
        foreach ([['paid', 100], ['pending_payment', 80], ['cancelled', 60]] as [$status, $total]) {
            Order::create([
                'tenant_id' => $tenant->id,
                'customer_name' => 'Maria do Brás',
                'customer_phone' => '5511999999999',
                'status' => $status,
                'total' => $total,
            ]);
        }

        $this->actingAs($owner, 'sanctum')->getJson('/api/painel/clientes')
            ->assertOk()
            ->assertJsonPath('data.0.name', 'Maria do Brás')
            ->assertJsonPath('data.0.orders_count', 3)
            ->assertJsonPath('data.0.total_spent', 100);
    }

    public function test_cancelamento_de_pedido_pendente_retorna_estoque_e_registra_responsavel(): void
    {
        $tenant = Tenant::factory()->create();
        $owner = User::factory()->create(['tenant_id' => $tenant->id, 'role' => 'tenant_owner']);
        $product = Product::create([
            'tenant_id' => $tenant->id,
            'name' => 'Camisa teste',
            'slug' => 'camisa-teste',
            'price' => 99.90,
            'inventory_type' => 'simple',
            'stock' => 0,
            'active' => true,
        ]);
        $order = Order::create([
            'tenant_id' => $tenant->id,
            'customer_name' => 'Cliente Pix',
            'customer_phone' => '5511988888888',
            'status' => 'pending_payment',
            'total' => 99.90,
        ]);
        $order->items()->create([
            'product_id' => $product->id,
            'product_name' => $product->name,
            'price' => $product->price,
            'quantity' => 1,
        ]);

        $this->actingAs($owner, 'sanctum')
            ->putJson("/api/painel/pedidos/{$order->id}/status", ['status' => 'cancelled'])
            ->assertOk()
            ->assertJsonPath('data.status', 'cancelled')
            ->assertJsonPath('data.status_history.0.responsible', $owner->name);

        $this->assertSame(1, $product->fresh()->stock);
        $this->assertNotNull($order->fresh()->inventory_released_at);
        $this->assertDatabaseHas('order_status_histories', [
            'order_id' => $order->id,
            'user_id' => $owner->id,
            'from_status' => 'pending_payment',
            'to_status' => 'cancelled',
        ]);
    }
}
