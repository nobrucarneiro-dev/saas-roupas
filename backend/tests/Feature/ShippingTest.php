<?php

namespace Tests\Feature;

use App\Models\Tenant;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class ShippingTest extends TestCase
{
    use RefreshDatabase;

    public function test_retorna_ids_de_produtos_indisponiveis_para_limpar_o_carrinho(): void
    {
        $tenant = Tenant::factory()->create([
            'slug' => 'loja-frete',
            'shipping_origin_cep' => '01001000',
        ]);
        $missingProductId = Str::uuid()->toString();

        $response = $this->postJson("/api/{$tenant->slug}/calcular-frete", [
            'destination_cep' => '06192150',
            'items' => [
                ['product_id' => $missingProductId, 'quantity' => 1],
            ],
        ]);

        $response
            ->assertUnprocessable()
            ->assertJsonPath('error_code', 'products_unavailable')
            ->assertJsonPath('data.missing_product_ids.0', $missingProductId);
    }

    public function test_loja_pode_oferecer_entrega_simples_sem_peso_cep_ou_integracao_externa(): void
    {
        $tenant = Tenant::factory()->create([
            'slug' => 'loja-entrega-simples',
            'shipping_national_enabled' => false,
            'shipping_pickup_enabled' => true,
            'shipping_pickup_address' => 'Rua do Brás, 100',
            'shipping_local_enabled' => true,
            'shipping_local_fee' => 12.50,
        ]);
        $product = Product::create([
            'tenant_id' => $tenant->id,
            'name' => 'Blusa',
            'slug' => 'blusa',
            'price' => 59.90,
            'stock' => 2,
            'active' => true,
        ]);

        $this->postJson("/api/{$tenant->slug}/calcular-frete", [
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
        ])->assertOk()
            ->assertJsonPath('data.options.0.method', 'pickup')
            ->assertJsonPath('data.options.1.method', 'local')
            ->assertJsonPath('data.options.1.price', 12.5);
    }
}
