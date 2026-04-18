# BACKEND — Implementação Checkout PLUS

## 🎯 OBJETIVO

Criar endpoints necessários para:
1. Autenticação do cliente final (separado do lojista)
2. Checkout com Mercado Pago
3. Gestão de endereços
4. Busca de CEP

---

## 📦 INSTALAÇÃO DE DEPENDÊNCIAS

```bash
# SDK do Mercado Pago
docker compose -f docker-compose.prod.yml exec laravel composer require mercadopago/dx-php
```

---

## 🗄️ MIGRATIONS

### 1. Tabela `customers`

```bash
docker compose -f docker-compose.prod.yml exec laravel php artisan make:migration create_customers_table
```

```php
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
            $table->unique(['tenant_id', 'email']); // email único por tenant
            $table->index('tenant_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('customers');
    }
};
```

### 2. Tabela `customer_addresses`

```bash
docker compose -f docker-compose.prod.yml exec laravel php artisan make:migration create_customer_addresses_table
```

```php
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
```

---

## 🏗️ MODELS

### 1. Model `Customer`

```bash
docker compose -f docker-compose.prod.yml exec laravel php artisan make:model Customer
```

```php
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
```

### 2. Model `CustomerAddress`

```bash
docker compose -f docker-compose.prod.yml exec laravel php artisan make:model CustomerAddress
```

```php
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
```

---

## 🔐 CONFIGURAR GUARD CUSTOMER

**`config/auth.php`**

```php
'guards' => [
    'web' => [
        'driver' => 'session',
        'provider' => 'users',
    ],

    'sanctum' => [
        'driver' => 'sanctum',
        'provider' => 'users',
    ],

    // ADICIONAR GUARD DO CUSTOMER
    'customer' => [
        'driver' => 'sanctum',
        'provider' => 'customers',
    ],
],

'providers' => [
    'users' => [
        'driver' => 'eloquent',
        'model' => App\Models\User::class,
    ],

    // ADICIONAR PROVIDER DO CUSTOMER
    'customers' => [
        'driver' => 'eloquent',
        'model' => App\Models\Customer::class,
    ],
],
```

---

## 🎮 CONTROLLERS

### 1. CustomerAuthController

```bash
docker compose -f docker-compose.prod.yml exec laravel php artisan make:controller CustomerAuthController
```

```php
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

        // Verificar se email já existe neste tenant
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
```

### 2. CheckoutController

```bash
docker compose -f docker-compose.prod.yml exec laravel php artisan make:controller CheckoutController
```

```php
<?php

namespace App\Http\Controllers;

use App\Models\Tenant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use MercadoPago\SDK;
use MercadoPago\Preference;
use MercadoPago\Item;

class CheckoutController extends Controller
{
    public function criarPreferencia(Request $request, string $slug): JsonResponse
    {
        $tenant = Tenant::where('slug', $slug)
            ->whereHas('subscription', fn($q) => $q->where('plan', 'plus'))
            ->firstOrFail();

        $customer = auth('customer')->user();

        if (!$customer) {
            return response()->json([
                'message' => 'Você precisa estar logado para finalizar a compra.',
                'status' => 'error',
            ], 401);
        }

        $validated = $request->validate([
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|uuid',
            'items.*.product_name' => 'required|string',
            'items.*.price' => 'required|numeric|min:0',
            'items.*.quantity' => 'required|integer|min:1',
        ]);

        SDK::setAccessToken(config('services.mercadopago.access_token'));

        $preference = new Preference();

        // Itens
        $mpItems = [];
        foreach ($validated['items'] as $item) {
            $mpItem = new Item();
            $mpItem->title = $item['product_name'];
            $mpItem->quantity = $item['quantity'];
            $mpItem->unit_price = (float) $item['price'];
            $mpItem->currency_id = 'BRL';
            $mpItems[] = $mpItem;
        }
        $preference->items = $mpItems;

        // Payer info
        $preference->payer = [
            'name' => $customer->name,
            'email' => $customer->email,
            'phone' => [
                'number' => $customer->phone,
            ],
        ];

        // URLs de retorno
        $frontendUrl = config('app.frontend_url');
        $preference->back_urls = [
            'success' => "{$frontendUrl}/{$slug}/checkout/sucesso",
            'failure' => "{$frontendUrl}/{$slug}/checkout/erro",
            'pending' => "{$frontendUrl}/{$slug}/checkout/pendente",
        ];
        $preference->auto_return = 'approved';

        // Referência externa (para webhook)
        $preference->external_reference = $customer->id . '|' . $tenant->id;

        $preference->save();

        return response()->json([
            'data' => [
                'init_point' => $preference->init_point,
                'sandbox_init_point' => $preference->sandbox_init_point ?? null,
                'preference_id' => $preference->id,
            ],
            'message' => 'Preferência criada com sucesso.',
            'status' => 'success',
        ]);
    }
}
```

### 3. CepController

```bash
docker compose -f docker-compose.prod.yml exec laravel php artisan make:controller CepController
```

```php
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

        // Cache por 24h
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
```

### 4. CustomerAddressController

```bash
docker compose -f docker-compose.prod.yml exec laravel php artisan make:controller CustomerAddressController
```

```php
<?php

namespace App\Http\Controllers;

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

        // Se marcado como padrão, desmarcar outros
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
```

---

## 🛣️ ROTAS

**`routes/api.php`**

```php
// Auth do cliente final (público)
Route::prefix('{slug}/auth')->group(function () {
    Route::post('/login', [CustomerAuthController::class, 'login']);
    Route::post('/registro', [CustomerAuthController::class, 'registro']);
    Route::post('/logout', [CustomerAuthController::class, 'logout'])->middleware('auth:customer');
    Route::get('/me', [CustomerAuthController::class, 'me'])->middleware('auth:customer');
});

// CEP (público)
Route::get('/{slug}/cep/{cep}', [CepController::class, 'buscar']);

// Checkout (requer auth customer)
Route::middleware('auth:customer')->group(function () {
    Route::post('/{slug}/checkout/criar-preferencia', [CheckoutController::class, 'criarPreferencia']);
    
    Route::prefix('{slug}/minha-conta')->group(function () {
        Route::get('/enderecos', [CustomerAddressController::class, 'index']);
        Route::post('/enderecos', [CustomerAddressController::class, 'store']);
    });
});
```

---

## 🔧 VARIÁVEIS DE AMBIENTE

**`.env.production`**

```env
# Mercado Pago
MERCADOPAGO_ACCESS_TOKEN=APP_USR-xxxxxxxx
MERCADOPAGO_PUBLIC_KEY=APP_USR-xxxxxxxx

# Frontend URL (para redirect do MP)
FRONTEND_URL=https://feirafy.com.br
```

**`config/services.php`**

```php
'mercadopago' => [
    'access_token' => env('MERCADOPAGO_ACCESS_TOKEN'),
    'public_key' => env('MERCADOPAGO_PUBLIC_KEY'),
],
```

---

## 📝 EXECUTAR MIGRATIONS

```bash
docker compose -f docker-compose.prod.yml exec laravel php artisan migrate --force
```

---

## ✅ CHECKLIST DE IMPLEMENTAÇÃO

- [ ] Instalar SDK Mercado Pago
- [ ] Criar migration `customers`
- [ ] Criar migration `customer_addresses`
- [ ] Criar model `Customer`
- [ ] Criar model `CustomerAddress`
- [ ] Configurar guard `customer` em `config/auth.php`
- [ ] Criar `CustomerAuthController`
- [ ] Criar `CheckoutController`
- [ ] Criar `CepController`
- [ ] Criar `CustomerAddressController`
- [ ] Adicionar rotas em `routes/api.php`
- [ ] Adicionar variáveis MP no `.env.production`
- [ ] Adicionar config MP em `config/services.php`
- [ ] Rodar migrations
- [ ] Testar endpoints com Postman/Insomnia
- [ ] Rebuild frontend: `docker compose -f docker-compose.prod.yml up -d --build nextjs`

---

## 🧪 TESTAR ENDPOINTS

```bash
# 1. Registro do customer
POST https://api.feirafy.com.br/api/oliveira/auth/registro
{
  "name": "João Silva",
  "email": "joao@example.com",
  "phone": "11999999999",
  "password": "senha123",
  "password_confirmation": "senha123"
}

# 2. Login
POST https://api.feirafy.com.br/api/oliveira/auth/login
{
  "email": "joao@example.com",
  "password": "senha123"
}

# 3. Me (verificar auth)
GET https://api.feirafy.com.br/api/oliveira/auth/me

# 4. Buscar CEP
GET https://api.feirafy.com.br/api/oliveira/cep/01310100

# 5. Criar preferência MP
POST https://api.feirafy.com.br/api/oliveira/checkout/criar-preferencia
{
  "items": [
    {
      "product_id": "uuid-do-produto",
      "product_name": "Calça Jeans",
      "price": 89.90,
      "quantity": 1
    }
  ]
}
```
