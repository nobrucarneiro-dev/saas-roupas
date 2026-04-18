#!/bin/bash

# ============================================================================
# SCRIPT DE IMPLEMENTAÇÃO COMPLETA — Backend Checkout PLUS
# ============================================================================
# Este script automatiza TODA a implementação do backend para checkout
# ============================================================================

set -e

echo "🚀 IMPLEMENTAÇÃO BACKEND CHECKOUT PLUS"
echo "======================================"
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

# Esperar um segundo para garantir timestamp diferente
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

# Encontrar o arquivo da migration customers
CUSTOMERS_MIGRATION=$(docker compose -f docker-compose.prod.yml exec laravel ls -t database/migrations | grep create_customers_table | head -n1 | tr -d '\r')

# Encontrar o arquivo da migration customer_addresses
ADDRESSES_MIGRATION=$(docker compose -f docker-compose.prod.yml exec laravel ls -t database/migrations | grep create_customer_addresses_table | head -n1 | tr -d '\r')

echo "Migration customers: $CUSTOMERS_MIGRATION"
echo "Migration addresses: $ADDRESSES_MIGRATION"
echo ""

# Criar conteúdo da migration customers
cat > /tmp/customers_migration.php << 'EOF'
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

# Criar conteúdo da migration customer_addresses
cat > /tmp/addresses_migration.php << 'EOF'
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

# Copiar para o container
docker cp /tmp/customers_migration.php "$(docker compose -f docker-compose.prod.yml ps -q laravel):/var/www/html/database/migrations/$CUSTOMERS_MIGRATION"
docker cp /tmp/addresses_migration.php "$(docker compose -f docker-compose.prod.yml ps -q laravel):/var/www/html/database/migrations/$ADDRESSES_MIGRATION"

echo "✅ Migrations preenchidas!"
echo ""

# ============================================================================
# 3. CRIAR MODELS
# ============================================================================

echo "📝 PASSO 3/8: Criando models..."
echo ""

# Model Customer
cat > /tmp/Customer.php << 'EOF'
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
cat > /tmp/CustomerAddress.php << 'EOF'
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

# Copiar models para o container
docker cp /tmp/Customer.php "$(docker compose -f docker-compose.prod.yml ps -q laravel):/var/www/html/app/Models/Customer.php"
docker cp /tmp/CustomerAddress.php "$(docker compose -f docker-compose.prod.yml ps -q laravel):/var/www/html/app/Models/CustomerAddress.php"

echo "✅ Models criados!"
echo ""

# ============================================================================
# 4. CRIAR CONTROLLERS
# ============================================================================

echo "📝 PASSO 4/8: Criando controllers..."
echo ""

# Criar diretório de controllers se não existir
docker compose -f docker-compose.prod.yml exec laravel mkdir -p app/Http/Controllers

# Controller CustomerAuthController
cat > /tmp/CustomerAuthController.php << 'EOF'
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
cat > /tmp/CepController.php << 'EOF'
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

# Copiar controllers para o container
docker cp /tmp/CustomerAuthController.php "$(docker compose -f docker-compose.prod.yml ps -q laravel):/var/www/html/app/Http/Controllers/CustomerAuthController.php"
docker cp /tmp/CepController.php "$(docker compose -f docker-compose.prod.yml ps -q laravel):/var/www/html/app/Http/Controllers/CepController.php"

echo "✅ Controllers criados!"
echo ""

# ============================================================================
# 5. ATUALIZAR CONFIG/AUTH.PHP
# ============================================================================

echo "📝 PASSO 5/8: Configurando guard 'customer'..."
echo ""

# Fazer backup do config/auth.php
docker compose -f docker-compose.prod.yml exec laravel cp config/auth.php config/auth.php.backup

# Adicionar guard e provider do customer
docker compose -f docker-compose.prod.yml exec laravel bash -c "cat >> config/auth.php" << 'EOF'

// Guard e provider para Customer (adicionado automaticamente)
// Para usar: auth('customer')->login($customer)
EOF

echo "⚠️  ATENÇÃO: Você precisa adicionar manualmente no config/auth.php:"
echo ""
echo "No array 'guards', adicionar:"
echo "'customer' => ['driver' => 'sanctum', 'provider' => 'customers'],"
echo ""
echo "No array 'providers', adicionar:"
echo "'customers' => ['driver' => 'eloquent', 'model' => App\Models\Customer::class],"
echo ""
echo "Pressione ENTER para continuar..."
read

# ============================================================================
# 6. ATUALIZAR ROTAS
# ============================================================================

echo "📝 PASSO 6/8: Adicionando rotas..."
echo ""

# Adicionar rotas ao routes/api.php
docker compose -f docker-compose.prod.yml exec laravel bash -c "cat >> routes/api.php" << 'EOF'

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
docker compose -f docker-compose.prod.yml exec laravel php artisan migrate:status | grep -E "(customers|customer_addresses)"

echo ""
echo "Verificando models:"
docker compose -f docker-compose.prod.yml exec laravel ls -la app/Models/ | grep -E "(Customer|CustomerAddress)"

echo ""
echo "Verificando controllers:"
docker compose -f docker-compose.prod.yml exec laravel ls -la app/Http/Controllers/ | grep -E "(Customer|Cep)"

echo ""
echo "======================================"
echo "✅ IMPLEMENTAÇÃO CONCLUÍDA!"
echo "======================================"
echo ""
echo "📋 PRÓXIMOS PASSOS:"
echo ""
echo "1. Editar config/auth.php manualmente para adicionar guard 'customer'"
echo "   Local: backend/config/auth.php"
echo ""
echo "2. Testar o cadastro:"
echo "   https://feirafy.com.br/oliveira/entrar"
echo ""
echo "3. Verificar logs se houver erro:"
echo "   docker compose -f docker-compose.prod.yml logs -f laravel"
echo ""
echo "4. Endpoints criados:"
echo "   POST /api/{slug}/auth/registro"
echo "   POST /api/{slug}/auth/login"
echo "   GET  /api/{slug}/auth/me"
echo "   GET  /api/{slug}/cep/{cep}"
echo ""
