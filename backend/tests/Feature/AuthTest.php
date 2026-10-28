<?php

namespace Tests\Feature;

use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use App\Jobs\SendVerificationEmailJob;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        // Limpa o cache entre testes para evitar acúmulo de rate limit counters
        Cache::flush();
    }

    // -------------------------------------------------------------------------
    // Helpers
    // -------------------------------------------------------------------------

    private function criarTenant(string $slug = 'loja-test'): array
    {
        $tenant = Tenant::create([
            'id'       => Str::uuid()->toString(),
            'name'     => 'Loja Test',
            'slug'     => $slug,
            'whatsapp' => '11999999999',
            'active'   => true,
        ]);

        Subscription::create([
            'tenant_id'  => $tenant->id,
            'plan'       => 'basic',
            'status'     => 'trial',
            'expires_at' => now()->addDays(14),
        ]);

        $user = User::create([
            'id'        => Str::uuid()->toString(),
            'tenant_id' => $tenant->id,
            'name'      => 'Dono da Loja',
            'email'     => $slug . '@example.com',
            'password'  => Hash::make('senha12345'),
            'role'      => 'tenant_owner',
            'active'    => true,
        ]);

        return [$tenant, $user];
    }

    // -------------------------------------------------------------------------
    // POST /api/auth/cadastro
    // -------------------------------------------------------------------------

    public function test_cadastro_cria_user_tenant_e_subscription(): void
    {
        Notification::fake();
        Queue::fake();

        $response = $this->postJson('/api/auth/cadastro', [
            'name'                  => 'João Silva',
            'email'                 => 'joao@example.com',
            'password'              => 'senha12345',
            'password_confirmation' => 'senha12345',
            'loja_nome'             => 'Loja do João',
            'loja_slug'             => 'loja-do-joao',
            'whatsapp'              => '11988887777',
            'plan'                  => 'basic',
        ]);

        $response->assertStatus(201)
            ->assertJsonStructure(['user', 'role', 'tenant'])
            ->assertJsonPath('role', 'tenant_owner');

        $this->assertDatabaseHas('users', ['email' => 'joao@example.com', 'role' => 'tenant_owner']);
        $this->assertDatabaseHas('tenants', ['slug' => 'loja-do-joao', 'active' => true]);
        $this->assertDatabaseHas('subscriptions', ['plan' => 'basic', 'status' => 'trial']);

        Queue::assertPushed(SendVerificationEmailJob::class, function (SendVerificationEmailJob $job) {
            return $job->user->email === 'joao@example.com';
        });
    }

    public function test_cadastro_normaliza_email_e_slug(): void
    {
        Notification::fake();

        $this->postJson('/api/auth/cadastro', [
            'name'                  => 'Maria',
            'email'                 => '  MARIA@EXAMPLE.COM  ',
            'password'              => 'senha12345',
            'password_confirmation' => 'senha12345',
            'loja_nome'             => 'Loja da Maria',
            'loja_slug'             => 'Loja Da Maria',
            'whatsapp'              => '(11) 9 8888-7777',
            'plan'                  => 'basic',
        ])->assertStatus(201);

        $this->assertDatabaseHas('users', ['email' => 'maria@example.com']);
        $this->assertDatabaseHas('tenants', ['slug' => 'loja-da-maria', 'whatsapp' => '11988887777']);
    }

    public function test_cadastro_rejeita_email_duplicado(): void
    {
        Notification::fake();

        $payload = [
            'name'                  => 'Usuário',
            'email'                 => 'dup@example.com',
            'password'              => 'senha12345',
            'password_confirmation' => 'senha12345',
            'loja_nome'             => 'Loja A',
            'loja_slug'             => 'loja-a',
            'whatsapp'              => '11999999999',
            'plan'                  => 'basic',
        ];

        $this->postJson('/api/auth/cadastro', $payload)->assertStatus(201);

        $this->postJson('/api/auth/cadastro', array_merge($payload, ['loja_slug' => 'loja-b']))
            ->assertStatus(422)
            ->assertJsonPath('errors.email.0', 'Este e-mail já está cadastrado.');
    }

    public function test_cadastro_rejeita_slug_duplicado(): void
    {
        Notification::fake();

        $payload = [
            'name'                  => 'Usuário',
            'email'                 => 'slug1@example.com',
            'password'              => 'senha12345',
            'password_confirmation' => 'senha12345',
            'loja_nome'             => 'Loja Slug',
            'loja_slug'             => 'loja-slug-unica',
            'whatsapp'              => '11999999999',
            'plan'                  => 'basic',
        ];

        $this->postJson('/api/auth/cadastro', $payload)->assertStatus(201);

        $this->postJson('/api/auth/cadastro', array_merge($payload, ['email' => 'slug2@example.com']))
            ->assertStatus(422)
            ->assertJsonPath('errors.loja_slug.0', 'Este endereço da loja já está em uso. Tente outro.');
    }

    public function test_cadastro_rejeita_plano_invalido(): void
    {
        $this->postJson('/api/auth/cadastro', [
            'name'                  => 'Usuário',
            'email'                 => 'u@example.com',
            'password'              => 'senha12345',
            'password_confirmation' => 'senha12345',
            'loja_nome'             => 'Loja',
            'loja_slug'             => 'loja',
            'whatsapp'              => '11999999999',
            'plan'                  => 'enterprise',
        ])->assertStatus(422)
            ->assertJsonPath('errors.plan.0', 'O plano selecionado não está disponível.');
    }

    // -------------------------------------------------------------------------
    // POST /api/auth/login
    // -------------------------------------------------------------------------

    public function test_login_com_credenciais_validas(): void
    {
        [, $user] = $this->criarTenant();

        $response = $this->postJson('/api/auth/login', [
            'email'    => $user->email,
            'password' => 'senha12345',
        ]);

        $response->assertStatus(200)
            ->assertJsonStructure(['user', 'role', 'tenant'])
            ->assertJsonPath('user.email', $user->email)
            ->assertJsonPath('role', 'tenant_owner');
    }

    public function test_login_retorna_401_para_senha_errada(): void
    {
        [, $user] = $this->criarTenant('loja-senha-errada');

        $this->postJson('/api/auth/login', [
            'email'    => $user->email,
            'password' => 'senha-errada',
        ])->assertStatus(401)
            ->assertJsonPath('message', 'Credenciais inválidas');
    }

    public function test_login_retorna_401_para_usuario_inativo(): void
    {
        [, $user] = $this->criarTenant('loja-inativa');
        $user->update(['active' => false]);

        $this->postJson('/api/auth/login', [
            'email'    => $user->email,
            'password' => 'senha12345',
        ])->assertStatus(401)
            ->assertJsonPath('message', 'Credenciais inválidas');
    }

    public function test_login_normaliza_email_em_uppercase(): void
    {
        [, $user] = $this->criarTenant('loja-case');

        $this->postJson('/api/auth/login', [
            'email'    => strtoupper($user->email),
            'password' => 'senha12345',
        ])->assertStatus(200);
    }

    // -------------------------------------------------------------------------
    // GET /api/auth/verificar-email/{id}/{hash}
    // -------------------------------------------------------------------------

    public function test_verificacao_de_email_com_link_valido(): void
    {
        [, $user] = $this->criarTenant('loja-verify');

        $this->assertNull($user->email_verified_at);

        $url = URL::temporarySignedRoute(
            'auth.verification.verify',
            now()->addMinutes(60),
            ['id' => $user->id, 'hash' => sha1($user->email)]
        );

        $response = $this->get($url);

        $response->assertRedirect();
        $this->assertStringContainsString('email_verification=success', $response->headers->get('Location'));
        $this->assertNotNull($user->fresh()->email_verified_at);
    }

    public function test_verificacao_de_email_com_hash_invalido(): void
    {
        [, $user] = $this->criarTenant('loja-bad-hash');

        $url = URL::temporarySignedRoute(
            'auth.verification.verify',
            now()->addMinutes(60),
            ['id' => $user->id, 'hash' => 'hash-invalido']
        );

        $response = $this->get($url);

        $response->assertRedirect();
        $this->assertStringContainsString('email_verification=failed', $response->headers->get('Location'));
        $this->assertNull($user->fresh()->email_verified_at);
    }

    public function test_verificacao_de_email_ja_verificado(): void
    {
        [, $user] = $this->criarTenant('loja-already-verified');
        // email_verified_at não está no $fillable — usar forceFill
        $user->forceFill(['email_verified_at' => now()])->save();

        $url = URL::temporarySignedRoute(
            'auth.verification.verify',
            now()->addMinutes(60),
            ['id' => $user->id, 'hash' => sha1($user->email)]
        );

        $response = $this->get($url);

        $response->assertRedirect();
        $this->assertStringContainsString('email_verification=already_verified', $response->headers->get('Location'));
    }

    // -------------------------------------------------------------------------
    // POST /api/auth/logout
    // -------------------------------------------------------------------------

    public function test_logout_destroi_sessao(): void
    {
        [, $user] = $this->criarTenant('loja-logout');

        $this->actingAs($user)
            ->postJson('/api/auth/logout')
            ->assertStatus(204);
    }
}
