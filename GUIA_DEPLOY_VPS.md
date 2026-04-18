# 🚀 GUIA DE DEPLOY — VPS (Produção)
## Atualizar código na VPS com as novas funcionalidades

---

## 📦 ARQUIVOS QUE PRECISAM SER ENVIADOS PARA A VPS

### Migrations (5 arquivos novos):
```
backend/database/migrations/2026_04_18_172637_add_plan_to_tenants_table.php
backend/database/migrations/2026_04_18_172638_create_customers_table.php
backend/database/migrations/2026_04_18_172639_create_addresses_table.php
backend/database/migrations/2026_04_18_172640_create_reviews_table.php
backend/database/migrations/2026_04_18_172641_add_customer_id_to_orders_table.php
```

### Models (3 novos + 2 atualizados):
```
backend/app/Models/Customer.php          (NOVO)
backend/app/Models/Address.php           (NOVO)
backend/app/Models/Review.php            (NOVO)
backend/app/Models/Tenant.php            (ATUALIZADO - plan)
backend/app/Models/Order.php             (ATUALIZADO - customer_id)
```

### Controllers (6 novos):
```
backend/app/Http/Controllers/CustomerAuth/CustomerAuthController.php
backend/app/Http/Controllers/CustomerArea/CustomerAddressController.php
backend/app/Http/Controllers/CustomerArea/CustomerOrderController.php
backend/app/Http/Controllers/Publico/CepController.php
backend/app/Http/Controllers/Publico/ReviewController.php
backend/app/Http/Controllers/Painel/ReviewModerationController.php
```

### Seeders (3 atualizados):
```
backend/database/seeders/SuperAdminSeeder.php
backend/database/seeders/TenantPilotoSeeder.php
backend/database/seeders/ProductSeeder.php
```

### Configurações:
```
backend/config/auth.php     (guard customer)
backend/routes/api.php      (19 novas rotas)
```

---

## 🔄 MÉTODO 1: DEPLOY VIA GIT (Recomendado)

### No seu computador local:

```bash
# 1. Commitar todas as mudanças
cd /home/nobrucarneiro/develop/SaaS-roupas
git add .
git commit -m "feat: sistema de clientes, planos e reviews + upload R2"
git push origin main
```

### Na VPS:

```bash
# 1. Navegar até o diretório
cd /home/deploy/saas-bras-dev

# 2. Fazer pull do código
git pull origin main

# 3. Rebuild dos containers (para pegar novos arquivos)
docker compose -f docker-compose.prod.yml down
docker compose -f docker-compose.prod.yml up -d --build

# 4. Aguardar containers ficarem prontos
sleep 30

# 5. Rodar migrations
docker compose -f docker-compose.prod.yml exec laravel php artisan migrate --force

# 6. Rodar seeders (apenas primeira vez)
docker compose -f docker-compose.prod.yml exec laravel php artisan db:seed --class=SuperAdminSeeder --force
docker compose -f docker-compose.prod.yml exec laravel php artisan db:seed --class=TenantPilotoSeeder --force
docker compose -f docker-compose.prod.yml exec laravel php artisan db:seed --class=ProductSeeder --force

# 7. Otimizar
docker compose -f docker-compose.prod.yml exec laravel composer dump-autoload
docker compose -f docker-compose.prod.yml exec laravel php artisan config:cache
docker compose -f docker-compose.prod.yml exec laravel php artisan route:cache
```

---

## ✅ VALIDAÇÃO APÓS DEPLOY

Execute na VPS:

```bash
docker compose -f docker-compose.prod.yml exec laravel php artisan tinker --execute="
echo '=== VALIDAÇÃO COMPLETA ===' . PHP_EOL . PHP_EOL;

// 1. Verificar coluna plan
\$hasPlan = Schema::hasColumn('tenants', 'plan');
echo '1. Coluna plan em tenants: ' . (\$hasPlan ? '✅' : '❌') . PHP_EOL;

// 2. Verificar tabelas novas
echo '2. Tabela customers: ' . (Schema::hasTable('customers') ? '✅' : '❌') . PHP_EOL;
echo '3. Tabela addresses: ' . (Schema::hasTable('addresses') ? '✅' : '❌') . PHP_EOL;
echo '4. Tabela reviews: ' . (Schema::hasTable('reviews') ? '✅' : '❌') . PHP_EOL . PHP_EOL;

// 3. Verificar dados
\$tenant = App\Models\Tenant::where('slug', 'oliveira')->first();
\$user = App\Models\User::where('email', 'dono@lojaoliveiraoficial.com.br')->first();
\$produtos = App\Models\Product::where('tenant_id', \$tenant->id ?? '')->count();

echo '5. Tenant Oliveira: ' . (\$tenant ? '✅' : '❌') . PHP_EOL;
if (\$tenant) {
    echo '   Plano: ' . (\$tenant->plan ?: '❌ VAZIO') . PHP_EOL;
}

echo '6. Owner Oliveira: ' . (\$user ? '✅' : '❌') . PHP_EOL;
if (\$user) {
    echo '   Email Verificado: ' . (\$user->email_verified_at ? '✅' : '❌') . PHP_EOL;
    echo '   Senha Correta: ' . (Hash::check('Oliveira@123', \$user->password) ? '✅' : '❌') . PHP_EOL;
}

echo '7. Produtos: ' . \$produtos . ' ' . (\$produtos >= 5 ? '✅' : '❌') . PHP_EOL . PHP_EOL;

// 4. Testar Models novos
echo '8. Models carregados:' . PHP_EOL;
echo '   Customer: ' . (class_exists('App\Models\Customer') ? '✅' : '❌') . PHP_EOL;
echo '   Address: ' . (class_exists('App\Models\Address') ? '✅' : '❌') . PHP_EOL;
echo '   Review: ' . (class_exists('App\Models\Review') ? '✅' : '❌') . PHP_EOL;

echo PHP_EOL . '=== TOTAIS ===' . PHP_EOL;
echo 'Usuários: ' . App\Models\User::count() . PHP_EOL;
echo 'Tenants: ' . App\Models\Tenant::count() . PHP_EOL;
echo 'Produtos: ' . App\Models\Product::count() . PHP_EOL;
echo 'Customers: ' . App\Models\Customer::count() . PHP_EOL;
"
```

---

## 🧪 TESTES FINAIS

### 1. Testar Login do Lojista:
```bash
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "dono@lojaoliveiraoficial.com.br",
    "password": "Oliveira@123"
  }' | python3 -m json.tool
```

### 2. Testar Listagem de Produtos:
```bash
curl http://localhost:8000/api/oliveira/produtos | python3 -m json.tool
```

### 3. Testar Consulta CEP:
```bash
curl http://localhost:8000/api/oliveira/cep/01310100 | python3 -m json.tool
```

### 4. Ver logs se algo der errado:
```bash
docker compose -f docker-compose.prod.yml logs laravel --tail=50
```

---

## 🎯 CREDENCIAIS APÓS DEPLOY

### Super Admin:
- **Email:** admin@feirafy.com.br
- **Senha:** Admin@Senha123

### Loja Oliveira (Tenant Piloto):
- **URL:** https://feirafy.com.br/oliveira
- **Email:** dono@lojaoliveiraoficial.com.br
- **Senha:** Oliveira@123
- **Plano:** Plus

### 5 Produtos Criados:
1. Camiseta Básica Branca — R$ 39,90
2. Calça Jeans Masculina — R$ 89,90
3. Vestido Floral Feminino — R$ 129,90
4. Jaqueta Jeans Unissex — R$ 149,90
5. Tênis Casual Preto — R$ 179,90

---

## 📊 CHECKLIST DE DEPLOY

- [ ] Código atualizado na VPS (git pull ou cópia manual)
- [ ] Containers reconstruídos (`docker compose up -d --build`)
- [ ] Migrations executadas (`migrate --force`)
- [ ] Seeders executados (SuperAdmin, TenantPiloto, Product)
- [ ] Autoloader atualizado (`composer dump-autoload`)
- [ ] Caches otimizados (`config:cache`, `route:cache`)
- [ ] Validação completa (todos ✅)
- [ ] Testes de API funcionando
- [ ] Login funcionando

---

## ⚠️ IMPORTANTE

**TROCAR AS SENHAS EM PRODUÇÃO REAL:**
- Super Admin: `Admin@Senha123` → trocar
- Owner Oliveira: `Oliveira@123` → trocar

---

**Pronto! Todos os arquivos locais estão corretos e organizados.** 

Agora é só fazer o deploy usando o método que preferir! 🚀
