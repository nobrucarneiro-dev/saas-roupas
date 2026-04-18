#!/bin/bash

# ============================================================================
# SCRIPT DE IMPLEMENTAÇÃO COMPLETA — Backend Checkout PLUS (V3)
# ============================================================================
# Versão que previne duplicações e usa estrutura correta de pastas
# ============================================================================

set -e

echo "🚀 IMPLEMENTAÇÃO BACKEND CHECKOUT PLUS - V3 (SEM DUPLICAÇÃO)"
echo "=============================================================="
echo ""

# Verificar se está no diretório correto
if [ ! -f "docker-compose.prod.yml" ]; then
    echo "❌ Erro: docker-compose.prod.yml não encontrado!"
    exit 1
fi

# ============================================================================
# 0. VERIFICAR SE JÁ FOI IMPLEMENTADO
# ============================================================================

echo "🔍 Verificando se já foi implementado..."
echo ""

if docker compose -f docker-compose.prod.yml exec laravel grep -q "CustomerAuth/CustomerAuthController" routes/api.php 2>/dev/null; then
    echo "✅ Backend checkout JÁ ESTÁ IMPLEMENTADO!"
    echo ""
    echo "As rotas já existem em routes/api.php"
    echo ""
    echo "Para reinstalar, execute primeiro:"
    echo "   ./RESET_COMPLETO.sh"
    echo ""
    exit 0
fi

echo "✅ Ainda não implementado. Continuando..."
echo ""

# ============================================================================
# 1. CRIAR ESTRUTURA DE PASTAS
# ============================================================================

echo "📁 PASSO 1/9: Criando estrutura de pastas..."
echo ""

docker compose -f docker-compose.prod.yml exec laravel mkdir -p app/Http/Controllers/CustomerAuth
docker compose -f docker-compose.prod.yml exec laravel mkdir -p app/Http/Controllers/CustomerArea
docker compose -f docker-compose.prod.yml exec laravel mkdir -p app/Http/Controllers/Publico

echo "✅ Estrutura de pastas criada!"
echo ""

# ============================================================================
# 2. CRIAR MIGRATIONS
# ============================================================================

echo "📝 PASSO 2/9: Criando migrations..."
echo ""

docker compose -f docker-compose.prod.yml exec laravel php artisan make:migration create_customers_table
sleep 2
docker compose -f docker-compose.prod.yml exec laravel php artisan make:migration create_customer_addresses_table

echo "✅ Migrations criadas!"
echo ""

# ============================================================================
# 3. PREENCHER MIGRATIONS
# ============================================================================

echo "📝 PASSO 3/9: Preenchendo migrations..."
echo ""

CUSTOMERS_MIGRATION=$(docker compose -f docker-compose.prod.yml exec laravel bash -c "ls -t database/migrations/*create_customers_table.php 2>/dev/null | head -n1" | tr -d '\r')
ADDRESSES_MIGRATION=$(docker compose -f docker-compose.prod.yml exec laravel bash -c "ls -t database/migrations/*create_customer_addresses_table.php 2>/dev/null | head -n1" | tr -d '\r')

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
            $table->string('phone')->nullable();
            $table->string('cpf', 14)->nullable();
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
# 4. CRIAR MODELS
# ============================================================================

echo "📝 PASSO 4/9: Criando models..."
echo ""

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
        'cpf',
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
# 5. CRIAR CONTROLLERS (NA ESTRUTURA CORRETA)
# ============================================================================

echo "📝 PASSO 5/9: Criando controllers..."
echo ""

# CustomerAuthController na pasta CustomerAuth/
docker compose -f docker-compose.prod.yml exec -T laravel bash -c "cat > app/Http/Controllers/CustomerAuth/CustomerAuthController.php" << 'EOF'
<?php

namespace App\Http\Controllers\CustomerAuth;

use App\Http\Controllers\Controller;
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
            'phone' => 'nullable|string|max:20',
            'cpf' => 'nullable|string|size:14',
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
            'phone' => $validated['phone'] ?? null,
            'cpf' => $validated['cpf'] ?? null,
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

# CepController na pasta Publico/
docker compose -f docker-compose.prod.yml exec -T laravel bash -c "cat > app/Http/Controllers/Publico/CepController.php" << 'EOF'
<?php

namespace App\Http\Controllers\Publico;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

class CepController extends Controller
{
    public function show(string $slug, string $cep): JsonResponse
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

# CustomerAddressController na pasta CustomerArea/
docker compose -f docker-compose.prod.yml exec -T laravel bash -c "cat > app/Http/Controllers/CustomerArea/CustomerAddressController.php" << 'EOF'
<?php

namespace App\Http\Controllers\CustomerArea;

use App\Http\Controllers\Controller;
use App\Models\CustomerAddress;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CustomerAddressController extends Controller
{
    public function index(): JsonResponse
    {
        $customer = auth('customer')->user();
        $enderecos = CustomerAddress::where('customer_id', $customer->id)->get();

        return response()->json([
            'data' => $enderecos,
            'message' => 'Endereços listados.',
            'status' => 'success',
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $customer = auth('customer')->user();

        $validated = $request->validate([
            'cep' => 'required|string|max:9',
            'rua' => 'required|string|max:255',
            'numero' => 'required|string|max:20',
            'complemento' => 'nullable|string|max:255',
            'bairro' => 'required|string|max:100',
            'cidade' => 'required|string|max:100',
            'estado' => 'required|string|size:2',
            'padrao' => 'boolean',
        ]);

        if ($validated['padrao'] ?? false) {
            CustomerAddress::where('customer_id', $customer->id)
                ->update(['padrao' => false]);
        }

        $endereco = CustomerAddress::create([
            'customer_id' => $customer->id,
            ...$validated,
        ]);

        return response()->json([
            'data' => $endereco,
            'message' => 'Endereço salvo com sucesso.',
            'status' => 'success',
        ], 201);
    }
}
EOF

echo "✅ Controllers criados na estrutura correta!"
echo ""

# ============================================================================
# 6. ADICIONAR ROTAS (SOMENTE SE NÃO EXISTIR)
# ============================================================================

echo "📝 PASSO 6/9: Adicionando rotas..."
echo ""

docker compose -f docker-compose.prod.yml exec laravel cp routes/api.php routes/api.php.backup

docker compose -f docker-compose.prod.yml exec -T laravel bash -c "cat >> routes/api.php" << 'EOF'

/*
|--------------------------------------------------------------------------
| Cliente Final — Autenticação e Área do Cliente (Plano Plus)
|--------------------------------------------------------------------------
*/
// Autenticação do cliente final (sem auth)
Route::prefix('{slug}/auth')->name('customer.auth.')->middleware('throttle:60,1')->group(function () {
    Route::post('/registro', [\App\Http\Controllers\CustomerAuth\CustomerAuthController::class, 'registro'])->name('registro');
    Route::post('/login', [\App\Http\Controllers\CustomerAuth\CustomerAuthController::class, 'login'])->name('login');
});

// Área autenticada do cliente final
Route::prefix('{slug}')->middleware(['auth:customer'])->group(function () {
    Route::get('/auth/me', [\App\Http\Controllers\CustomerAuth\CustomerAuthController::class, 'me'])->name('customer.auth.me');
    Route::post('/auth/logout', [\App\Http\Controllers\CustomerAuth\CustomerAuthController::class, 'logout'])->name('customer.auth.logout');
    
    // Endereços
    Route::prefix('minha-conta')->name('customer.')->group(function () {
        Route::get('/enderecos', [\App\Http\Controllers\CustomerArea\CustomerAddressController::class, 'index'])->name('enderecos.index');
        Route::post('/enderecos', [\App\Http\Controllers\CustomerArea\CustomerAddressController::class, 'store'])->name('enderecos.store');
    });
});

// Consulta CEP (público)
Route::get('/{slug}/cep/{cep}', [\App\Http\Controllers\Publico\CepController::class, 'show'])->name('publico.cep.show');
EOF

echo "✅ Rotas adicionadas!"
echo ""

# ============================================================================
# 7. ATUALIZAR CONFIG/AUTH.PHP
# ============================================================================

echo "📝 PASSO 7/9: Configurando guard 'customer'..."
echo ""

docker compose -f docker-compose.prod.yml exec laravel cp config/auth.php config/auth.php.backup

docker compose -f docker-compose.prod.yml exec laravel php -r "
\$config = file_get_contents('config/auth.php');

if (strpos(\$config, \"'customer' =>\") === false) {
    \$config = str_replace(
        \"'sanctum' => [\n            'driver' => 'sanctum',\n            'provider' => 'users',\n        ],\",
        \"'sanctum' => [\n            'driver' => 'sanctum',\n            'provider' => 'users',\n        ],\n\n        'customer' => [\n            'driver' => 'sanctum',\n            'provider' => 'customers',\n        ],\",
        \$config
    );
}

if (strpos(\$config, \"'customers' =>\") === false) {
    \$config = str_replace(
        \"'users' => [\n            'driver' => 'eloquent',\n            'model' => App\\\Models\\\User::class,\n        ],\",
        \"'users' => [\n            'driver' => 'eloquent',\n            'model' => App\\\Models\\\User::class,\n        ],\n\n        'customers' => [\n            'driver' => 'eloquent',\n            'model' => App\\\Models\\\Customer::class,\n        ],\",
        \$config
    );
}

file_put_contents('config/auth.php', \$config);
echo \"✅ Guard 'customer' configurado!\n\";
"

echo ""

# ============================================================================
# 8. EXECUTAR MIGRATIONS
# ============================================================================

echo "📝 PASSO 8/9: Executando migrations..."
echo ""

docker compose -f docker-compose.prod.yml exec laravel php artisan migrate --force

echo "✅ Migrations executadas!"
echo ""

# ============================================================================
# 9. VERIFICAR IMPLEMENTAÇÃO
# ============================================================================

echo "📝 PASSO 9/9: Verificando implementação..."
echo ""

echo "Migrations executadas:"
docker compose -f docker-compose.prod.yml exec laravel php artisan migrate:status | grep -E "(customers|customer_addresses|personal_access)"

echo ""
echo "=============================================================="
echo "✅ IMPLEMENTAÇÃO CONCLUÍDA COM SUCESSO!"
echo "=============================================================="
echo ""
echo "📋 TESTE AGORA:"
echo ""
echo "1. Acessar: https://feirafy.com.br/oliveira/entrar"
echo "2. Clicar em 'Criar conta'"
echo "3. Preencher os dados e cadastrar"
echo ""
echo "📝 Endpoints criados:"
echo "   POST /api/{slug}/auth/registro"
echo "   POST /api/{slug}/auth/login"
echo "   GET  /api/{slug}/auth/me"
echo "   POST /api/{slug}/auth/logout"
echo "   GET  /api/{slug}/cep/{cep}"
echo "   GET  /api/{slug}/minha-conta/enderecos"
echo "   POST /api/{slug}/minha-conta/enderecos"
echo ""
echo "Se houver erro, verificar logs:"
echo "   docker compose -f docker-compose.prod.yml logs -f laravel"
echo ""
