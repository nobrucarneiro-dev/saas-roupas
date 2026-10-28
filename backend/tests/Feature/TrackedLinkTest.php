<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TrackedLinkTest extends TestCase
{
    use RefreshDatabase;

    public function test_cria_link_curto_e_preserva_origem_ate_o_destino(): void
    {
        $tenant = Tenant::factory()->create(['slug' => 'moda-bras']);
        $user = User::factory()->create(['tenant_id' => $tenant->id, 'role' => 'tenant_owner']);
        $product = Product::create([
            'tenant_id' => $tenant->id,
            'name' => 'Vestido midi',
            'slug' => 'vestido-midi',
            'price' => 129.90,
            'stock' => 3,
            'active' => true,
        ]);

        $created = $this->actingAs($user, 'sanctum')->postJson('/api/painel/links-rastreaveis', [
            'product_id' => $product->id,
            'source' => 'instagram',
            'campaign' => 'Stories Setembro',
        ])->assertCreated();

        $code = $created->json('data.code');
        $this->getJson("/api/links/{$code}")
            ->assertOk()
            ->assertJsonPath('data.target_url', '/moda-bras/produtos/vestido-midi?src=instagram.stories_setembro');

        $this->assertDatabaseHas('tracked_links', ['code' => $code, 'clicks' => 1]);
    }
}
