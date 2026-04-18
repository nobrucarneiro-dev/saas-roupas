# CORREÇÃO URGENTE — Tabela personal_access_tokens

## 🚨 PROBLEMA

```
SQLSTATE[42P01]: Undefined table: 7 ERROR: relation "personal_access_tokens" does not exist
```

A tabela do Laravel Sanctum não foi criada no banco de produção.

---

## ✅ SOLUÇÃO RÁPIDA

### 1. Verificar se a migration do Sanctum existe

```bash
# Na VPS
cd /home/nobrucarneiro/develop/SaaS-roupas

# Verificar se existe migration do Sanctum
docker compose -f docker-compose.prod.yml exec laravel ls -la database/migrations | grep sanctum
```

Se NÃO existir a migration do Sanctum, executar:

```bash
# Publicar migration do Sanctum
docker compose -f docker-compose.prod.yml exec laravel php artisan vendor:publish --provider="Laravel\Sanctum\SanctumServiceProvider"
```

### 2. Executar migrations pendentes

```bash
# Executar todas as migrations pendentes
docker compose -f docker-compose.prod.yml exec laravel php artisan migrate --force

# Se aparecer erro de "Nothing to migrate", forçar:
docker compose -f docker-compose.prod.yml exec laravel php artisan migrate:status
```

### 3. Se a tabela ainda não for criada, criar manualmente

```bash
# Conectar ao PostgreSQL
docker compose -f docker-compose.prod.yml exec postgres psql -U postgres -d saas_bras_production

# Executar SQL:
CREATE TABLE IF NOT EXISTS personal_access_tokens (
    id BIGSERIAL PRIMARY KEY,
    tokenable_type VARCHAR(255) NOT NULL,
    tokenable_id UUID NOT NULL,
    name VARCHAR(255) NOT NULL,
    token VARCHAR(64) NOT NULL UNIQUE,
    abilities TEXT,
    last_used_at TIMESTAMP,
    expires_at TIMESTAMP,
    created_at TIMESTAMP,
    updated_at TIMESTAMP
);

CREATE INDEX personal_access_tokens_tokenable_type_tokenable_id_index 
    ON personal_access_tokens (tokenable_type, tokenable_id);

\q
```

---

## 🔍 VERIFICAR SE FOI RESOLVIDO

```bash
# Listar todas as tabelas do banco
docker compose -f docker-compose.prod.yml exec postgres psql -U postgres -d saas_bras_production -c "\dt"

# Deve aparecer:
# - personal_access_tokens
# - customers (se já criou a migration)
# - customer_addresses (se já criou a migration)
```

---

## ⚠️ MIGRATIONS ADICIONAIS NECESSÁRIAS

O backend ainda precisa das migrations de `customers` e `customer_addresses`.

### Criar migrations

```bash
# Migration customers
docker compose -f docker-compose.prod.yml exec laravel php artisan make:migration create_customers_table

# Migration customer_addresses
docker compose -f docker-compose.prod.yml exec laravel php artisan make:migration create_customer_addresses_table
```

Depois, seguir o guia: **BACKEND_CHECKOUT_IMPLEMENTACAO.md** para o conteúdo das migrations.

---

## 🎯 ORDEM DE EXECUÇÃO CORRETA

1. ✅ Publicar migration Sanctum
2. ✅ Criar migration `customers`
3. ✅ Criar migration `customer_addresses`
4. ✅ Executar todas as migrations
5. ✅ Testar cadastro do cliente novamente

---

## 📝 SCRIPT COMPLETO (COPIAR E COLAR)

```bash
cd /home/nobrucarneiro/develop/SaaS-roupas

# 1. Publicar migration do Sanctum
docker compose -f docker-compose.prod.yml exec laravel php artisan vendor:publish --provider="Laravel\Sanctum\SanctumServiceProvider" --tag="sanctum-migrations"

# 2. Executar migrations
docker compose -f docker-compose.prod.yml exec laravel php artisan migrate --force

# 3. Verificar tabelas criadas
docker compose -f docker-compose.prod.yml exec postgres psql -U postgres -d saas_bras_production -c "\dt" | grep personal_access_tokens

# 4. Testar novamente o cadastro
# Acessar: https://feirafy.com.br/oliveira/entrar
```

---

## 🐛 SE O ERRO PERSISTIR

```bash
# Ver logs do Laravel
docker compose -f docker-compose.prod.yml logs -f laravel

# Ver estrutura da tabela (se existir)
docker compose -f docker-compose.prod.yml exec postgres psql -U postgres -d saas_bras_production -c "\d personal_access_tokens"
```

---

## ✅ CHECKLIST

- [ ] Migration do Sanctum publicada
- [ ] Tabela `personal_access_tokens` criada
- [ ] Migration `customers` criada (próximo passo)
- [ ] Migration `customer_addresses` criada (próximo passo)
- [ ] Todas as migrations executadas
- [ ] Cadastro de cliente funcionando
