<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BusinessProfilesAndPosTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_configures_segment_and_creates_auto_part_metadata(): void
    {
        [$tenant, $user] = $this->tenantUser();

        $this->actingAs($user, 'sanctum')->putJson('/api/painel/loja', [
            'business_segment' => 'auto_parts',
        ])->assertOk()->assertJsonPath('data.business_segment', 'auto_parts');

        $response = $this->actingAs($user, 'sanctum')->postJson('/api/painel/produtos', [
            'name' => 'Farol dianteiro Onix',
            'price' => 549.90,
            'description' => 'Farol dianteiro compatível para teste.',
            'inventory_type' => 'simple',
            'stock' => 3,
            'sku' => 'FAR-ONIX-001',
            'barcode' => '7890000000012',
            'category' => 'Faróis',
            'attributes' => [
                'brand' => 'Arteb',
                'part_number' => 'ABC-123',
                'vehicle_make' => 'Chevrolet',
                'vehicle_model' => 'Onix',
                'year_start' => '2020',
                'year_end' => '2024',
                'side' => 'Direito',
            ],
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.sku', 'FAR-ONIX-001')
            ->assertJsonPath('data.attributes.vehicle_model', 'Onix');
        $this->assertDatabaseHas('products', [
            'tenant_id' => $tenant->id,
            'sku' => 'FAR-ONIX-001',
            'category' => 'Faróis',
        ]);
    }

    public function test_craft_product_supports_made_to_order(): void
    {
        [, $user] = $this->tenantUser();

        $this->actingAs($user, 'sanctum')->postJson('/api/painel/produtos', [
            'name' => 'Caneca personalizada',
            'price' => 59.90,
            'description' => 'Caneca artesanal personalizada sob encomenda.',
            'inventory_type' => 'simple',
            'stock' => 10,
            'made_to_order' => true,
            'production_days' => 5,
            'attributes' => ['material' => 'Cerâmica', 'personalization_options' => 'Nome e cor'],
        ])->assertCreated()
            ->assertJsonPath('data.made_to_order', true)
            ->assertJsonPath('data.production_days', 5);
    }

    public function test_beauty_profile_accepts_cosmetic_and_perfume_metadata(): void
    {
        [$tenant, $user] = $this->tenantUser();

        $this->actingAs($user, 'sanctum')->putJson('/api/painel/loja', [
            'business_segment' => 'beauty',
        ])->assertOk()->assertJsonPath('data.business_segment', 'beauty');

        $this->actingAs($user, 'sanctum')->postJson('/api/painel/produtos', [
            'name' => 'Perfume Floral 100 ml',
            'price' => 189.90,
            'inventory_type' => 'simple',
            'stock' => 8,
            'sku' => 'PERF-FLORAL-100',
            'category' => 'Perfumes',
            'attributes' => [
                'brand' => 'Marca teste',
                'product_type' => 'Perfume',
                'fragrance_family' => 'Floral',
                'concentration' => 'Eau de Parfum',
                'volume_ml' => '100',
                'target_audience' => 'Unissex',
                'skin_type' => 'Todos',
                'anvisa_registration' => '25351.000000/2026-00',
            ],
        ])->assertCreated()
            ->assertJsonPath('data.category', 'Perfumes')
            ->assertJsonPath('data.attributes.fragrance_family', 'Floral')
            ->assertJsonPath('data.attributes.volume_ml', '100');

        $this->assertDatabaseHas('products', [
            'tenant_id' => $tenant->id,
            'sku' => 'PERF-FLORAL-100',
            'category' => 'Perfumes',
        ]);
    }

    public function test_pos_sale_is_paid_and_decrements_the_shared_inventory(): void
    {
        [$tenant, $user] = $this->tenantUser();
        $product = Product::create([
            'tenant_id' => $tenant->id,
            'name' => 'Camiseta balcão',
            'slug' => 'camiseta-balcao',
            'price' => 100,
            'inventory_type' => 'variants',
            'sizes' => ['M'],
            'stock' => 2,
            'active' => true,
        ]);
        $variant = ProductVariant::create([
            'tenant_id' => $tenant->id,
            'product_id' => $product->id,
            'size' => 'M',
            'color' => 'Preta',
            'variant_key' => ProductVariant::makeKey('M', 'Preta'),
            'stock' => 2,
            'active' => true,
        ]);

        $response = $this->actingAs($user, 'sanctum')->postJson('/api/painel/pdv/vendas', [
            'items' => [[
                'product_id' => $product->id,
                'variant_id' => $variant->id,
                'quantity' => 1,
            ]],
            'payment_method' => 'pix',
            'discount' => 10,
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.status', 'paid')
            ->assertJsonPath('data.sales_channel', 'pos')
            ->assertJsonPath('data.payment_method', 'pix')
            ->assertJsonPath('data.total', 90);

        $this->assertSame(1, $product->fresh()->stock);
        $this->assertSame(1, $variant->fresh()->stock);
        $this->assertDatabaseHas('orders', [
            'tenant_id' => $tenant->id,
            'sales_channel' => 'pos',
            'status' => 'paid',
        ]);
        $this->assertDatabaseCount('order_status_histories', 1);
    }

    private function tenantUser(): array
    {
        $tenant = Tenant::factory()->create();
        $user = User::factory()->create([
            'tenant_id' => $tenant->id,
            'role' => 'tenant_owner',
        ]);

        return [$tenant, $user];
    }
}
