<?php

namespace Tests\Feature;

use App\Jobs\RegisterFunnelEvent;
use App\Models\FunnelEvent;
use App\Models\Product;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Str;
use Tests\TestCase;

class FunnelEventTest extends TestCase
{
    use RefreshDatabase;

    public function test_recebe_evento_publico_sem_dados_pessoais(): void
    {
        Queue::fake();
        $tenant = Tenant::factory()->create(['slug' => 'loja-funil']);

        $this->postJson("/api/{$tenant->slug}/funil-eventos", [
            'event_id' => Str::uuid()->toString(),
            'event' => 'store_view',
            'source' => 'instagram',
            'visitor_id' => Str::uuid()->toString(),
        ])->assertAccepted();

        Queue::assertPushed(RegisterFunnelEvent::class);
    }

    public function test_rejeita_produto_de_outra_loja(): void
    {
        Queue::fake();
        $tenant = Tenant::factory()->create(['slug' => 'loja-a']);
        $otherTenant = Tenant::factory()->create(['slug' => 'loja-b']);
        $product = Product::factory()->for($otherTenant)->create(['active' => true]);

        $this->postJson("/api/{$tenant->slug}/funil-eventos", [
            'event_id' => Str::uuid()->toString(),
            'event' => 'product_view',
            'product_id' => $product->id,
        ])->assertNotFound();

        Queue::assertNothingPushed();
    }

    public function test_job_e_idempotente_por_event_id(): void
    {
        $tenant = Tenant::factory()->create();
        $eventId = Str::uuid()->toString();
        $visitorId = Str::uuid()->toString();
        $job = new RegisterFunnelEvent(
            $eventId,
            $tenant->id,
            'store_view',
            null,
            'tiktok',
            $visitorId,
        );

        $job->handle();
        $job->handle();

        $this->assertSame(1, FunnelEvent::whereKey($eventId)->count());
        $this->assertDatabaseHas('funnel_events', [
            'id' => $eventId,
            'tenant_id' => $tenant->id,
            'source' => 'tiktok',
        ]);
    }

    public function test_dashboard_separa_funil_por_loja_origem_e_produto(): void
    {
        $tenant = Tenant::factory()->create();
        $otherTenant = Tenant::factory()->create();
        $owner = User::factory()->create([
            'tenant_id' => $tenant->id,
            'role' => 'tenant_owner',
        ]);
        $product = Product::factory()->for($tenant)->create();

        FunnelEvent::create([
            'id' => Str::uuid()->toString(),
            'tenant_id' => $tenant->id,
            'product_id' => $product->id,
            'event' => 'product_view',
            'source' => 'instagram',
        ]);
        FunnelEvent::create([
            'id' => Str::uuid()->toString(),
            'tenant_id' => $otherTenant->id,
            'event' => 'store_view',
            'source' => 'tiktok',
        ]);

        $this->actingAs($owner, 'sanctum')
            ->getJson('/api/painel/analytics')
            ->assertOk()
            ->assertJsonPath('data.funil_30_dias.product_view', 1)
            ->assertJsonPath('data.funil_30_dias.store_view', 0)
            ->assertJsonFragment([
                'source' => 'instagram',
                'event' => 'product_view',
                'total' => 1,
            ])
            ->assertJsonFragment([
                'product_id' => $product->id,
                'product_name' => $product->name,
                'event' => 'product_view',
                'total' => 1,
            ])
            ->assertJsonMissing(['source' => 'tiktok']);
    }
}
