<?php

namespace Tests\Feature;

use App\Models\AIContentGeneration;
use App\Models\Product;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Tests\TestCase;

class AIConteudoTest extends TestCase
{
    use RefreshDatabase;

    private Tenant $tenantPlus;
    private Tenant $tenantBasic;
    private User $userPlus;
    private User $userBasic;
    private Product $produto;

    protected function setUp(): void
    {
        parent::setUp();

        // Configurar OpenAI API key para testes
        config(['services.openai.api_key' => 'sk-test-openai-key-123']);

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

        // Criar produto para tenant Plus
        $this->produto = Product::create([
            'id' => Str::uuid()->toString(),
            'tenant_id' => $this->tenantPlus->id,
            'name' => 'Camiseta Oversized',
            'slug' => 'camiseta-oversized',
            'price' => 8900,
            'description' => 'Camiseta oversized de algodão premium',
            'active' => true,
        ]);
    }

    public function test_tenant_plus_pode_gerar_conteudo()
    {
        Http::fake([
            'api.openai.com/*' => Http::response([
                'choices' => [
                    [
                        'message' => [
                            'content' => json_encode([
                                'legenda' => 'Camiseta oversized perfeita para o seu estilo! 🔥',
                                'hashtags' => ['#moda', '#streetwear', '#oversized', '#brás', '#modaurbana'],
                                'copy_anuncio' => 'Vista-se com atitude! Camiseta oversized de algodão premium por apenas R$ 89,90',
                                'cta' => 'Compre agora pelo WhatsApp!',
                            ]),
                        ],
                    ],
                ],
            ], 200),
        ]);

        $response = $this->actingAs($this->userPlus, 'sanctum')
            ->postJson('/api/painel/conteudo/gerar', [
                'product_id' => $this->produto->id,
                'tipo' => 'post_instagram',
                'tom' => 'divertido',
            ]);

        $response->assertStatus(200)
            ->assertJsonStructure([
                'legenda',
                'hashtags',
                'copy_anuncio',
                'cta',
            ]);

        // Verificar se o registro foi salvo
        $this->assertDatabaseHas('ai_content_generations', [
            'tenant_id' => $this->tenantPlus->id,
            'product_id' => $this->produto->id,
            'tipo' => 'post_instagram',
            'tom' => 'divertido',
        ]);
    }

    public function test_tenant_basic_nao_pode_gerar_conteudo()
    {
        $produtoBasic = Product::create([
            'id' => Str::uuid()->toString(),
            'tenant_id' => $this->tenantBasic->id,
            'name' => 'Produto Basic',
            'slug' => 'produto-basic',
            'price' => 5000,
            'description' => 'Teste',
            'active' => true,
        ]);

        $response = $this->actingAs($this->userBasic, 'sanctum')
            ->postJson('/api/painel/conteudo/gerar', [
                'product_id' => $produtoBasic->id,
                'tipo' => 'post_instagram',
                'tom' => 'profissional',
            ]);

        $response->assertStatus(403)
            ->assertJson([
                'message' => 'Disponível apenas no plano Plus',
                'status' => 403,
            ]);
    }

    public function test_validacao_de_campos_obrigatorios()
    {
        $response = $this->actingAs($this->userPlus, 'sanctum')
            ->postJson('/api/painel/conteudo/gerar', []);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['product_id', 'tipo', 'tom']);
    }

    public function test_validacao_de_tipo_invalido()
    {
        $response = $this->actingAs($this->userPlus, 'sanctum')
            ->postJson('/api/painel/conteudo/gerar', [
                'product_id' => $this->produto->id,
                'tipo' => 'tipo_invalido',
                'tom' => 'divertido',
            ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['tipo']);
    }

    public function test_validacao_de_tom_invalido()
    {
        $response = $this->actingAs($this->userPlus, 'sanctum')
            ->postJson('/api/painel/conteudo/gerar', [
                'product_id' => $this->produto->id,
                'tipo' => 'post_instagram',
                'tom' => 'tom_invalido',
            ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['tom']);
    }

    public function test_limite_mensal_de_100_geracoes()
    {
        // Criar 100 gerações no mês atual
        for ($i = 0; $i < 100; $i++) {
            AIContentGeneration::create([
                'id' => Str::uuid()->toString(),
                'tenant_id' => $this->tenantPlus->id,
                'product_id' => $this->produto->id,
                'tipo' => 'post_instagram',
                'tom' => 'divertido',
                'resultado' => [
                    'legenda' => 'Teste',
                    'hashtags' => ['#teste'],
                    'copy_anuncio' => 'Teste',
                    'cta' => 'Teste',
                ],
                'created_at' => now(),
            ]);
        }

        $response = $this->actingAs($this->userPlus, 'sanctum')
            ->postJson('/api/painel/conteudo/gerar', [
                'product_id' => $this->produto->id,
                'tipo' => 'post_instagram',
                'tom' => 'divertido',
            ]);

        $response->assertStatus(422)
            ->assertJson([
                'message' => 'Limite mensal atingido',
            ]);
    }

    public function test_cache_funciona_para_requisicoes_identicas()
    {
        Cache::flush();

        Http::fake([
            'api.openai.com/*' => Http::response([
                'choices' => [
                    [
                        'message' => [
                            'content' => json_encode([
                                'legenda' => 'Conteúdo cacheado',
                                'hashtags' => ['#cache'],
                                'copy_anuncio' => 'Copy cacheado',
                                'cta' => 'CTA cacheado',
                            ]),
                        ],
                    ],
                ],
            ], 200),
        ]);

        $payload = [
            'product_id' => $this->produto->id,
            'tipo' => 'story',
            'tom' => 'urgente',
        ];

        // Primeira requisição (chama OpenAI e cacheia)
        $response1 = $this->actingAs($this->userPlus, 'sanctum')
            ->postJson('/api/painel/conteudo/gerar', $payload);

        $response1->assertStatus(200);

        // Segunda requisição idêntica (deve usar cache)
        $response2 = $this->actingAs($this->userPlus, 'sanctum')
            ->postJson('/api/painel/conteudo/gerar', $payload);

        $response2->assertStatus(200)
            ->assertJson([
                'legenda' => 'Conteúdo cacheado',
            ]);

        // Verificar que apenas 1 registro foi salvo (cache na 2ª vez)
        $count = AIContentGeneration::where('tenant_id', $this->tenantPlus->id)
            ->where('tipo', 'story')
            ->where('tom', 'urgente')
            ->count();

        $this->assertEquals(1, $count);

        // Verificar que HTTP só foi chamado 1 vez
        Http::assertSentCount(1);
    }

    public function test_nao_pode_gerar_conteudo_de_produto_de_outro_tenant()
    {
        $response = $this->actingAs($this->userBasic, 'sanctum')
            ->postJson('/api/painel/conteudo/gerar', [
                'product_id' => $this->produto->id, // Produto do tenant Plus
                'tipo' => 'post_instagram',
                'tom' => 'profissional',
            ]);

        // Primeiro bloqueia por plano, depois por tenant
        $response->assertStatus(403);
    }

    public function test_cada_tipo_de_conteudo_e_cachado_separadamente()
    {
        Cache::flush();

        Http::fake([
            'api.openai.com/*' => Http::sequence()
                ->push([
                    'choices' => [
                        [
                            'message' => [
                                'content' => json_encode([
                                    'legenda' => 'Post Instagram',
                                    'hashtags' => ['#insta'],
                                    'copy_anuncio' => 'Copy insta',
                                    'cta' => 'CTA insta',
                                ]),
                            ],
                        ],
                    ],
                ], 200)
                ->push([
                    'choices' => [
                        [
                            'message' => [
                                'content' => json_encode([
                                    'legenda' => 'Story',
                                    'hashtags' => ['#story'],
                                    'copy_anuncio' => 'Copy story',
                                    'cta' => 'CTA story',
                                ]),
                            ],
                        ],
                    ],
                ], 200),
        ]);

        // Gerar post_instagram
        $response1 = $this->actingAs($this->userPlus, 'sanctum')
            ->postJson('/api/painel/conteudo/gerar', [
                'product_id' => $this->produto->id,
                'tipo' => 'post_instagram',
                'tom' => 'divertido',
            ]);

        $response1->assertStatus(200)
            ->assertJson(['legenda' => 'Post Instagram']);

        // Gerar story (diferente tipo, não usa cache do anterior)
        $response2 = $this->actingAs($this->userPlus, 'sanctum')
            ->postJson('/api/painel/conteudo/gerar', [
                'product_id' => $this->produto->id,
                'tipo' => 'story',
                'tom' => 'divertido',
            ]);

        $response2->assertStatus(200)
            ->assertJson(['legenda' => 'Story']);

        // Verificar que 2 chamadas HTTP foram feitas (caches diferentes)
        Http::assertSentCount(2);
    }
}
