<?php

namespace Tests\Feature;

use App\Models\Tenant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProductInventoryManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_vendedor_cria_e_edita_produto_com_variacoes(): void
    {
        $tenant = Tenant::factory()->create();
        $user = User::factory()->create([
            'tenant_id' => $tenant->id,
            'role' => 'tenant_owner',
        ]);

        $response = $this->actingAs($user, 'sanctum')->postJson('/api/painel/produtos', [
            'name' => 'Calça pantalona',
            'price' => 149.90,
            'description' => 'Calça de alfaiataria para teste.',
            'images' => ['https://example.com/calca.webp'],
            'inventory_type' => 'variants',
            'variants' => [
                ['size' => 'M', 'color' => 'Preta', 'stock' => 2],
                ['size' => 'G', 'color' => 'Preta', 'stock' => 3],
            ],
            'active' => true,
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.inventory_type', 'variants')
            ->assertJsonPath('data.stock', 5)
            ->assertJsonCount(2, 'data.variants');

        $productId = $response->json('data.id');
        $this->assertDatabaseHas('products', ['id' => $productId, 'stock' => 5]);
        $this->assertDatabaseCount('product_variants', 2);

        $this->actingAs($user, 'sanctum')->putJson("/api/painel/produtos/{$productId}", [
            'inventory_type' => 'unique',
            'stock' => 1,
            'variants' => [],
        ])->assertOk()
            ->assertJsonPath('data.inventory_type', 'unique')
            ->assertJsonPath('data.stock', 1);

        $this->assertDatabaseCount('product_variants', 0);
    }

    public function test_rejeita_combinacao_de_variacao_duplicada(): void
    {
        $tenant = Tenant::factory()->create();
        $user = User::factory()->create(['tenant_id' => $tenant->id, 'role' => 'tenant_owner']);

        $this->actingAs($user, 'sanctum')->postJson('/api/painel/produtos', [
            'name' => 'Blusa teste',
            'price' => 79.90,
            'description' => 'Blusa para validar combinação duplicada.',
            'inventory_type' => 'variants',
            'variants' => [
                ['size' => 'M', 'color' => 'Azul', 'stock' => 1],
                ['size' => 'm', 'color' => 'azul', 'stock' => 2],
            ],
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('variants');

        $this->assertDatabaseCount('products', 0);
    }

    public function test_duplica_produto_sem_duplicar_estoque_e_permite_reposicao_rapida(): void
    {
        $tenant = Tenant::factory()->create();
        $user = User::factory()->create(['tenant_id' => $tenant->id, 'role' => 'tenant_owner']);
        $product = \App\Models\Product::create([
            'tenant_id' => $tenant->id,
            'name' => 'Conjunto moletom',
            'slug' => 'conjunto-moletom',
            'price' => 129.90,
            'description' => 'Produto para duplicação.',
            'images' => ['https://example.com/moletom.webp'],
            'stock' => 5,
            'active' => true,
        ]);

        $duplicate = $this->actingAs($user, 'sanctum')
            ->postJson("/api/painel/produtos/{$product->id}/duplicar")
            ->assertCreated()
            ->assertJsonPath('data.stock', 0)
            ->assertJsonPath('data.active', false);

        $copyId = $duplicate->json('data.id');
        $this->actingAs($user, 'sanctum')
            ->postJson("/api/painel/produtos/{$copyId}/repor-estoque", ['amount' => 2])
            ->assertOk()
            ->assertJsonPath('data.stock', 2);

        $this->assertSame(5, $product->fresh()->stock);
    }
}
