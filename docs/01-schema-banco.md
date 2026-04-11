# Schema do Banco de Dados

## Regras globais
- Todos os IDs são UUID
- Todo model com `tenant_id` (exceto `users` do super_admin, que tem `tenant_id = null`)
- Usar trait `BelongsToTenant` no Laravel para escopo automático

---

## Tabelas de Negócio

### tenants
```sql
id          uuid PK
name        varchar
slug        varchar UNIQUE   -- imutável após criação, usado na URL pública
whatsapp    varchar          -- DDI incluso: 5511999999999
instagram   varchar          -- @ da loja
active      boolean default true
created_at  timestamp
```
> ⚠️ `slug` nunca pode ser alterado após criação.

### users
```sql
id                  uuid PK
tenant_id           uuid FK → tenants.id   -- NULL = super_admin
name                varchar
email               varchar UNIQUE
password            varchar
role                enum('super_admin','tenant_owner','tenant_member')
email_verified_at   timestamp nullable
active              boolean default true
created_at          timestamp
updated_at          timestamp
```

### subscriptions
```sql
id          uuid PK
tenant_id   uuid FK → tenants.id
plan        enum('basic','plus')
status      enum('active','inactive','trial')
expires_at  timestamp
created_at  timestamp
```

### invitations
```sql
id          uuid PK
tenant_id   uuid FK → tenants.id
email       varchar
role        enum('tenant_owner','tenant_member') default 'tenant_member'
token       varchar UNIQUE   -- token do link de convite
accepted_at timestamp nullable
expires_at  timestamp        -- created_at + 48h
created_at  timestamp
```

### products
```sql
id          uuid PK
tenant_id   uuid FK → tenants.id
name        varchar
slug        varchar
price       decimal(10,2)
description text
images      json             -- array de URLs públicas do R2
stock       integer default 0
active      boolean default true
created_at  timestamp
updated_at  timestamp
```
> Plano basic: máximo 50 produtos ativos. Bloquear criação acima do limite.

### orders
```sql
id              uuid PK
tenant_id       uuid FK → tenants.id
customer_name   varchar
customer_phone  varchar
status          enum('new','paid','shipped','delivered') default 'new'
total           decimal(10,2)
created_at      timestamp
```

### order_items
```sql
id          uuid PK
order_id    uuid FK → orders.id
product_id  uuid FK → products.id
price       decimal(10,2)   -- snapshot do preço no momento da compra
quantity    integer
```
> ⚠️ `price` deve ser copiado do produto no momento da compra, não referenciado.

### product_events (analytics)
```sql
id          uuid PK
tenant_id   uuid FK → tenants.id
product_id  uuid FK → products.id
action      enum('view','whatsapp_click','checkout_start','purchase')
created_at  timestamp
```
> Inserções via queue do Laravel — assíncrono, não bloqueia a requisição.

---

## Tabelas nativas do Laravel

### sessions (driver: database)
```sql
id            varchar PK
user_id       uuid nullable
ip_address    varchar nullable
user_agent    text nullable
payload       longtext
last_activity integer
```

### password_reset_tokens
```sql
email       varchar PK
token       varchar
created_at  timestamp
```

### personal_access_tokens (Sanctum Bearer)
```sql
id              bigint PK
tokenable_type  varchar
tokenable_id    uuid
name            varchar
token           varchar UNIQUE
abilities       text nullable
last_used_at    timestamp nullable
expires_at      timestamp nullable
created_at      timestamp
```

---

## Índices recomendados
```sql
-- Performance em multi-tenant queries
CREATE INDEX idx_products_tenant ON products(tenant_id, active);
CREATE INDEX idx_orders_tenant ON orders(tenant_id, status);
CREATE INDEX idx_product_events_tenant ON product_events(tenant_id, created_at);
CREATE INDEX idx_users_tenant ON users(tenant_id);
-- Slug lookup na loja pública
CREATE UNIQUE INDEX idx_tenants_slug ON tenants(slug);
CREATE UNIQUE INDEX idx_products_slug ON products(tenant_id, slug);
```
