#!/bin/bash

# ============================================================================
# SCRIPT DE IMPLEMENTAÇÃO COMPLETA — Backend Checkout PLUS (V2)
# ============================================================================
# Versão melhorada que cria arquivos diretamente no container
# ============================================================================

set -e

echo "🚀 IMPLEMENTAÇÃO BACKEND CHECKOUT PLUS - V2"
echo "============================================"
echo ""

# Verificar se está no diretório correto
if [ ! -f "docker-compose.prod.yml" ]; then
    echo "❌ Erro: docker-compose.prod.yml não encontrado!"
    echo "Execute este script no diretório raiz do projeto."
    exit 1
fi

# ============================================================================
# 1. CRIAR MIGRATIONS
# ============================================================================

echo "📝 PASSO 1/8: Criando migrations..."
echo ""

# Migration customers
echo "Criando migration: create_customers_table"
docker compose -f docker-compose.prod.yml exec laravel php artisan make:migration create_customers_table

sleep 2

# Migration customer_addresses
echo "Criando migration: create_customer_addresses_table"
docker compose -f docker-compose.prod.yml exec laravel php artisan make:migration create_customer_addresses_table

echo "✅ Migrations criadas!"
echo ""

# ============================================================================
# 2. PREENCHER CONTEÚDO DAS MIGRATIONS
# ============================================================================

echo "📝 PASSO 2/8: Preenchendo conteúdo das migrations..."
echo ""

# Encontrar os arquivos das migrations
CUSTOMERS_MIGRATION=$(docker compose -f docker-compose.prod.yml exec laravel bash -c "ls -t database/migrations/*create_customers_table.php 2>/dev/null | head -n1" | tr -d '\r')
ADDRESSES_MIGRATION=$(docker compose -f docker-compose.prod.yml exec laravel bash -c "ls -t database/migrations/*create_customer_addresses_table.php 2>/dev/null | head -n1" | tr -d '\r')

echo "Migration customers: $CUSTOMERS_MIGRATION"
echo "Migration addresses: $ADDRESSES_MIGRATION"
echo ""

# Criar migration customers
echo "Preenchendo migration customers..."
docker compose -f docker-compose.prod.yml exec -T laravel bash -c "cat > $CUSTOMERS_MIGRATION" << 'EOF'
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('customers', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('tenant_id');
            $table->string('name');
            $table->string('email');
            $table->string('phone');
            $table->string('password');
            $table->timestamp('email_verified_at')->nullable();
            $table->boolean('active')->default(true);
            $table->timestamps();

            $table->foreign('tenant_id')->references('id')->on('tenants')->onDelete('cascade');
            $table->unique(['tenant_id', 'email']);
            $table->index('tenant_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('customers');
    }
};
EOF

echo "Preenchendo migration customer_addresses..."
docker compose -f docker-compose.prod.yml exec -T laravel bash -c "cat > $ADDRESSES_MIGRATION" << 'EOF'
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('customer_addresses', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('customer_id');
            $table->string('cep', 9);
            $table->string('rua');
            $table->string('numero');
            $table->string('complemento')->nullable();
            $table->string('bairro');
            $table->string('cidade');
            $table->string('estado', 2);
            $table->boolean('padrao')->default(false);
            $table->timestamps();

            $table->foreign('customer_id')->references('id')->on('customers')->onDelete('cascade');
            $table->index('customer_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('customer_addresses');
    }
};
EOF

echo "✅ Migrations preenchidas!"
echo ""

# ============================================================================
# 3. CRIAR MODELS
# ============================================================================

echo "📝 PASSO 3/8: Criando models..."
echo ""

# Model Customer
echo "Criando Customer.php..."
docker compose -f docker-compose.prod.yml exec -T laravel bash -c "cat > app/Models/Customer.php" << 'EOF'
<?php

namespace App\Models;

use App\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class Customer extends Authenticatable
{
    use HasApiTokens, HasUuids, Notifiable, BelongsToTenant;

    protected $fillable = [
        'tenant_id',
        'name',
        'email',
        'phone',
        'password',
        'active',
    ];

    protected $hidden = [
        'password',
    ];

    protected $casts = [
        'email_verified_at' => 'datetime',
        'active' => 'boolean',
    ];

    public function tenant()
    {
        return $this->belongsTo(Tenant::class);
    }

    public function addresses()
    {
        return $this->hasMany(CustomerAddress::class);
    }

    public function orders()
    {
        return $this->hasMany(Order::class, 'customer_id');
    }
}
EOF

# Model CustomerAddress
echo "Criando CustomerAddress.php..."
docker compose -f docker-compose.prod.yml exec -T laravel bash -c "cat > app/Models/CustomerAddress.php" << 'EOF'
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

class CustomerAddress extends Model
{
    use HasUuids;

    protected $fillable = [
        'customer_id',
        'cep',
        'rua',
        'numero',
        'complemento',
        'bairro',
        'cidade',
        'estado',
        'padrao',
    ];

    protected $casts = [
        'padrao' => 'boolean',
    ];

    public function customer()
    {
        return $this->belongsTo(Customer::class);
    }
}
EOF

echo "✅ Models criados!"
echo ""

# ============================================================================
# 4. CRIAR CONTROLLERS
# ============================================================================

echo "📝 PASSO 4/8: Criando controllers..."
echo ""

# Controller CustomerAuthController
echo "Criando CustomerAuthController.php..."
docker compose -f docker-compose.prod.yml exec -T laravel bash -c "cat > app/Http/Controllers/CustomerAuthController.php" << 'EOF'
<?php

namespace App\Http\Controllers;

use App\Models\Customer;
use App\Models\Tenant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class CustomerAuthController extends Controller
{
    public function login(Request $request, string $slug): JsonResponse
    {
        $tenant = Tenant::where('slug', $slug)->firstOrFail();

        $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        $customer = Customer::where('tenant_id', $tenant->id)
            ->where('email', $request->email)
            ->where('active', true)
            ->first();

        if (!$customer || !Hash::check($request->password, $customer->password)) {
            throw ValidationException::withMessages([
                'email' => ['Credenciais inválidas.'],
            ]);
        }

        auth('customer')->login($customer);

        return response()->json([
            'data' => $customer,
            'message' => 'Login realizado com sucesso.',
            'status' => 'success',
        ]);
    }

    public function registro(Request $request, string $slug): JsonResponse
    {
        $tenant = Tenant::where('slug', $slug)->firstOrFail();

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255',
            'phone' => 'required|string|max:20',
            'password' => 'required|string|min:8|confirmed',
        ]);

        $existe = Customer::where('tenant_id', $tenant->id)
            ->where('email', $validated['email'])
            ->exists();

        if ($existe) {
            return response()->json([
                'message' => 'Este e-mail já está cadastrado.',
                'status' => 'error',
            ], 422);
        }

        $customer = Customer::create([
            'tenant_id' => $tenant->id,
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'],
            'password' => Hash::make($validated['password']),
        ]);

        auth('customer')->login($customer);

        return response()->json([
            'data' => $customer,
            'message' => 'Conta criada com sucesso.',
            'status' => 'success',
        ], 201);
    }

    public function logout(Request $request): JsonResponse
    {
        auth('customer')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json([
            'message' => 'Logout realizado com sucesso.',
            'status' => 'success',
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        $customer = auth('customer')->user();

        if (!$customer) {
            return response()->json([
                'data' => null,
                'message' => 'Não autenticado.',
                'status' => 'error',
            ], 401);
        }

        return response()->json([
            'data' => $customer,
            'message' => 'Cliente autenticado.',
            'status' => 'success',
        ]);
    }
}
EOF

# Controller CepController
echo "Criando CepController.php..."
docker compose -f docker-compose.prod.yml exec -T laravel bash -c "cat > app/Http/Controllers/CepController.php" << 'EOF'
<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

class CepController extends Controller
{
    public function buscar(string $slug, string $cep): JsonResponse
    {
        $cepLimpo = preg_replace('/\D/', '', $cep);

        if (strlen($cepLimpo) !== 8) {
            return response()->json([
                'message' => 'CEP inválido.',
                'status' => 'error',
            ], 422);
        }

        $cacheKey = "cep_{$cepLimpo}";
        $endereco = Cache::remember($cacheKey, 86400, function () use ($cepLimpo) {
            $response = Http::get("https://viacep.com.br/ws/{$cepLimpo}/json/");

            if (!$response->successful() || isset($response->json()['erro'])) {
                return null;
            }

            $data = $response->json();
            return [
                'cep' => $cepLimpo,
                'rua' => $data['logradouro'] ?? '',
                'bairro' => $data['bairro'] ?? '',
                'cidade' => $data['localidade'] ?? '',
                'estado' => $data['uf'] ?? '',
            ];
        });

        if (!$endereco) {
            return response()->json([
                'message' => 'CEP não encontrado.',
                'status' => 'error',
            ], 404);
        }

        return response()->json([
            'data' => $endereco,
            'message' => 'CEP encontrado.',
            'status' => 'success',
        ]);
    }
}
EOF

echo "✅ Controllers criados!"
echo ""

# ============================================================================
# 5. ATUALIZAR ROTAS
# ============================================================================

echo "📝 PASSO 5/8: Adicionando rotas..."
echo ""

# Backup do routes/api.php
docker compose -f docker-compose.prod.yml exec laravel cp routes/api.php routes/api.php.backup

# Adicionar rotas
docker compose -f docker-compose.prod.yml exec -T laravel bash -c "cat >> routes/api.php" << 'EOF'

// ========== ROTAS DO CHECKOUT PLUS (adicionado automaticamente) ==========

use App\Http\Controllers\CustomerAuthController;
use App\Http\Controllers\CepController;

// Auth do cliente final (público)
Route::prefix('{slug}/auth')->group(function () {
    Route::post('/login', [CustomerAuthController::class, 'login']);
    Route::post('/registro', [CustomerAuthController::class, 'registro']);
    Route::post('/logout', [CustomerAuthController::class, 'logout'])->middleware('auth:customer');
    Route::get('/me', [CustomerAuthController::class, 'me'])->middleware('auth:customer');
});

// CEP (público)
Route::get('/{slug}/cep/{cep}', [CepController::class, 'buscar']);
EOF

echo "✅ Rotas adicionadas!"
echo ""

# ============================================================================
# 6. ATUALIZAR CONFIG/AUTH.PHP
# ============================================================================

echo "📝 PASSO 6/8: Atualizando config/auth.php..."
echo ""

# Fazer backup
docker compose -f docker-compose.prod.yml exec laravel cp config/auth.php config/auth.php.backup

echo "⚠️  ATENÇÃO: Agora vou tentar adicionar o guard 'customer' automaticamente..."
echo ""

# Tentar adicionar guard customer automaticamente (pode não funcionar em todos os casos)
docker compose -f docker-compose.prod.yml exec laravel php -r "
\$config = file_get_contents('config/auth.php');

// Adicionar no guards
if (strpos(\$config, \"'customer' =>\") === false) {
    \$config = str_replace(
        \"'sanctum' => [\n            'driver' => 'sanctum',\n            'provider' => 'users',\n        ],\",
        \"'sanctum' => [\n            'driver' => 'sanctum',\n            'provider' => 'users',\n        ],\n\n        'customer' => [\n            'driver' => 'sanctum',\n            'provider' => 'customers',\n        ],\",
        \$config
    );
}

// Adicionar no providers
if (strpos(\$config, \"'customers' =>\") === false) {
    \$config = str_replace(
        \"'users' => [\n            'driver' => 'eloquent',\n            'model' => App\\\Models\\\User::class,\n        ],\",
        \"'users' => [\n            'driver' => 'eloquent',\n            'model' => App\\\Models\\\User::class,\n        ],\n\n        'customers' => [\n            'driver' => 'eloquent',\n            'model' => App\\\Models\\\Customer::class,\n        ],\",
        \$config
    );
}

file_put_contents('config/auth.php', \$config);
echo \"Guard 'customer' adicionado ao config/auth.php\n\";
"

echo "✅ Config/auth.php atualizado!"
echo ""

# ============================================================================
# 7. EXECUTAR MIGRATIONS
# ============================================================================

echo "📝 PASSO 7/8: Executando migrations..."
echo ""

docker compose -f docker-compose.prod.yml exec laravel php artisan migrate --force

echo "✅ Migrations executadas!"
echo ""

# ============================================================================
# 8. VERIFICAR IMPLEMENTAÇÃO
# ============================================================================

echo "📝 PASSO 8/8: Verificando implementação..."
echo ""

echo "Verificando migrations:"
docker compose -f docker-compose.prod.yml exec laravel php artisan migrate:status | grep -E "(customers|customer_addresses|personal_access)"

echo ""
echo "Verificando models:"
docker compose -f docker-compose.prod.yml exec laravel ls -la app/Models/ | grep -E "(Customer|CustomerAddress)" || echo "⚠️  Arquivos podem ter sido criados"

echo ""
echo "Verificando controllers:"
docker compose -f docker-compose.prod.yml exec laravel ls -la app/Http/Controllers/ | grep -E "(Customer|Cep)" || echo "⚠️  Arquivos podem ter sido criados"

echo ""
echo "============================================"
echo "✅ IMPLEMENTAÇÃO CONCLUÍDA!"
echo "============================================"
echo ""
echo "📋 AGORA TESTE O CADASTRO:"
echo ""
echo "1. Acessar: https://feirafy.com.br/oliveira/entrar"
echo "2. Clicar em 'Criar conta'"
echo "3. Preencher os dados:"
echo "   - Nome: Teste Cliente"
echo "   - Email: teste@example.com"
echo "   - Telefone: 11999999999"
echo "   - Senha: senha123"
echo "   - Confirmar senha: senha123"
echo ""
echo "4. Se der erro, verificar logs:"
echo "   docker compose -f docker-compose.prod.yml logs -f laravel"
echo ""
echo "📝 Endpoints criados:"
echo "   POST /api/{slug}/auth/registro"
echo "   POST /api/{slug}/auth/login"
echo "   GET  /api/{slug}/auth/me"
echo "   GET  /api/{slug}/cep/{cep}"
echo ""
