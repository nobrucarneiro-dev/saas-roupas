# CONTEXT.md — SaaS de Vendas para Lojistas

> Este arquivo é o contexto principal do projeto. Leia-o antes de qualquer tarefa.

---

## O que é esse projeto

Uma plataforma SaaS multi-tenant que transforma o Instagram de lojistas em um funil de vendas estruturado. Cada lojista tem uma loja online com catálogo de produtos e botão de compra via WhatsApp. Em planos superiores, checkout com pagamento direto no site.

**Cliente piloto:** loja do pai do desenvolvedor (tenant slug: `lojadopai`)

---

## Problema que resolve

Lojistas do Brás vendem via Instagram + WhatsApp + PIX sem nenhuma estrutura:
- catálogo desorganizado
- perguntas repetidas sobre preço e disponibilidade
- perda de clientes nas mensagens
- sem controle de pedidos
- sem presença digital profissional

---

## Fluxo principal

```
Instagram → link na bio → loja pública → página do produto → botão WhatsApp → pedido registrado
```

O cliente vê o produto no Instagram, clica no link, visualiza fotos/preço/tamanhos e abre conversa no WhatsApp com mensagem pré-preenchida.

---

## Stack

| Camada | Tecnologia |
|--------|-----------|
| Backend API | Laravel 11 (PHP 8.3) |
| Frontend público + painel | Next.js 14 (App Router) |
| Banco de dados | PostgreSQL 16 |
| Cache / filas | Redis 7 |
| Storage de imagens | Cloudflare R2 (S3-compatible) |
| Proxy reverso | Nginx |
| Containerização | Docker + Docker Compose |

---

## Estrutura de pastas

```
/
├── backend/          # Laravel — API + loja pública server-side
├── frontend/         # Next.js — painel do lojista
├── docker/
│   ├── laravel/
│   │   ├── Dockerfile.dev
│   │   └── Dockerfile.prod
│   ├── nextjs/
│   │   ├── Dockerfile.dev
│   │   └── Dockerfile.prod
│   └── nginx/
│       ├── dev.conf
│       └── prod.conf
├── docker-compose.dev.yml
├── docker-compose.prod.yml
└── CONTEXT.md
```

---

## Multi-tenancy

Cada loja é um tenant independente identificado pelo `slug`.

URLs de produção:
```
lojadopai.seudominio.com     # tenant do pai
minhaloja.seudominio.com     # tenant do dev
```

**Regra:** Todo model que pertence a um tenant DEVE ter `tenant_id`. Toda query DEVE filtrar por `tenant_id`. Use um trait `BelongsToTenant` no Laravel para garantir isso automaticamente.

---

## Autenticação e controle de acesso

### Biblioteca
Laravel Sanctum — autenticação híbrida:
- **Cookie-based (SPA):** usado pelo painel Next.js. Mais seguro, token não fica exposto no JS
- **Token Bearer:** disponível para integrações futuras (app mobile, webhooks)

### Roles do sistema

| Role | Quem é | tenant_id |
|------|--------|-----------|
| `super_admin` | Dono da plataforma (você) | `null` |
| `tenant_owner` | Lojista dono da loja | uuid do tenant |
| `tenant_member` | Funcionário convidado | uuid do tenant |

### Permissões por role

| Recurso | super_admin | tenant_owner | tenant_member |
|---------|-------------|--------------|---------------|
| Ver todos os tenants | ✓ | ✗ | ✗ |
| Criar/suspender tenants | ✓ | ✗ | ✗ |
| Convidar colaboradores | ✓ | ✓ (só no próprio tenant) | ✗ |
| Gerenciar produtos | ✓ | ✓ | ✓ |
| Ver pedidos | ✓ | ✓ | ✓ |
| Atualizar status pedido | ✓ | ✓ | ✓ |
| Editar dados da loja | ✓ | ✓ | ✗ |
| Ver analytics | ✓ | ✓ | ✗ |
| Ver assinatura | ✓ | ✓ | ✗ |

### Fluxo de autenticação (SPA cookie)

```
Next.js → GET  /sanctum/csrf-cookie   pega cookie XSRF (obrigatório antes do login)
        → POST /api/auth/login         envia email + password
        → cookie session criado        httpOnly, secure
        → todas as requisições seguintes usam o cookie automaticamente
        → se retornar 401 → redirecionar para /login no Next.js
```

### Fluxo de recuperação de senha

```
1. Usuário clica em "Esqueci minha senha"
2. POST /api/auth/esqueci-senha        envia email
3. Laravel dispara email com link único (expira em 60min)
4. Usuário clica no link → Next.js extrai token da URL
5. POST /api/auth/resetar-senha        envia token + email + nova senha
6. Laravel valida token, atualiza senha, invalida o token
7. Redirecionar para /login com mensagem de sucesso
```

Tabela nativa do Laravel usada: `password_reset_tokens`
```sql
email       varchar PK
token       varchar    -- hash do token
created_at  timestamp
```

### Fluxo de verificação de email

```
1. Usuário criado via convite recebe email de verificação
2. Clica no link → GET /api/auth/verificar-email/{id}/{hash}
3. Laravel marca email_verified_at
4. Redirecionar para /painel
```

Campo adicionado na tabela `users`:
```sql
email_verified_at  timestamp nullable
```

### Fluxo de convite de colaboradores

```
1. Owner ou super_admin POST /api/painel/equipe/convidar  { email, role }
2. Sistema cria registro em invitations com token único (expira 48h)
3. Email enviado com link: {FRONTEND_URL}/convite?token=xxx
4. Convidado acessa link → Next.js exibe formulário de nome + senha
5. POST /api/auth/aceitar-convite  { token, name, password }
6. Sistema valida token, cria user, marca accepted_at
7. Login automático → redirecionar para /painel
```

### Fluxo de troca de senha (usuário autenticado)

```
POST /api/auth/trocar-senha
body: { senha_atual, nova_senha, nova_senha_confirmation }

Validações:
- senha_atual deve bater com o hash atual
- nova_senha mínimo 8 caracteres
- nova_senha_confirmation deve ser igual
- após troca: invalidar TODAS as outras sessões ativas
```

### Revogar sessões (super_admin)

```
DELETE /api/admin/usuarios/{id}/sessoes
→ chama $user->tokens()->delete() + regenera session
→ útil ao remover um tenant_member ou suspender um tenant
```

### Middlewares Laravel

```php
// Aplicar em todas as rotas protegidas
->middleware(['auth:sanctum'])

// Grupos por role
->middleware(['auth:sanctum', 'role:super_admin'])
->middleware(['auth:sanctum', 'role:tenant_owner,tenant_member'])
->middleware(['auth:sanctum', 'role:tenant_owner'])

// Exigir email verificado
->middleware(['auth:sanctum', 'verified'])
```

### Tabelas nativas do Laravel utilizadas

```sql
-- Sessões (driver: database)
sessions
  id            varchar PK
  user_id       uuid nullable
  ip_address    varchar nullable
  user_agent    text nullable
  payload       longtext
  last_activity integer

-- Tokens de reset de senha
password_reset_tokens
  email         varchar PK
  token         varchar
  created_at    timestamp

-- Personal access tokens (Sanctum Bearer)
personal_access_tokens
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

## Schema do banco de dados

### users
```sql
id                  uuid PK
tenant_id           uuid FK → tenants.id   -- NULL para super_admin
name                varchar
email               varchar UNIQUE
password            varchar
role                enum('super_admin', 'tenant_owner', 'tenant_member')
email_verified_at   timestamp nullable
active              boolean default true
created_at          timestamp
updated_at          timestamp
```

### invitations
```sql
id          uuid PK
tenant_id   uuid FK → tenants.id
email       varchar
role        enum('tenant_owner', 'tenant_member') default 'tenant_member'
token       varchar UNIQUE          -- token do link de convite
accepted_at timestamp nullable
expires_at  timestamp               -- created_at + 48h
created_at  timestamp
```

### tenants
```sql
id          uuid PK
name        varchar
slug        varchar UNIQUE  -- usado na URL
whatsapp    varchar         -- número com DDI ex: 5511999999999
instagram   varchar         -- @ da loja
active      boolean default true
created_at  timestamp
```

### subscriptions
```sql
id                  uuid PK
tenant_id           uuid FK → tenants.id
plan                enum('basic', 'plus')
status              enum('active', 'inactive', 'trial')
expires_at          timestamp
created_at          timestamp
```

### products
```sql
id          uuid PK
tenant_id   uuid FK → tenants.id
name        varchar
slug        varchar
price       decimal(10,2)
description text
images      json            -- array de URLs do R2
stock       integer default 0
active      boolean default true
created_at  timestamp
updated_at  timestamp
```

### orders
```sql
id              uuid PK
tenant_id       uuid FK → tenants.id
customer_name   varchar
customer_phone  varchar
status          enum('new', 'paid', 'shipped', 'delivered') default 'new'
total           decimal(10,2)
created_at      timestamp
```

### order_items
```sql
id          uuid PK
order_id    uuid FK → orders.id
product_id  uuid FK → products.id
price       decimal(10,2)   -- preço no momento da compra
quantity    integer
```

### product_events (analytics)
```sql
id          uuid PK
tenant_id   uuid FK → tenants.id
product_id  uuid FK → products.id
action      enum('view', 'whatsapp_click', 'checkout_start', 'purchase')
created_at  timestamp
```

---

## Rotas da API (Laravel)

### Públicas — sem autenticação (loja do cliente final)
```
GET  /api/{slug}                    info da loja
GET  /api/{slug}/produtos           catálogo
GET  /api/{slug}/produtos/{slug}    produto individual
POST /api/{slug}/pedidos            registrar pedido (WhatsApp flow)
POST /api/{slug}/eventos            registrar evento de analytics
```

### Auth — sem autenticação
```
GET  /sanctum/csrf-cookie                     obrigatório antes do login (SPA)
POST /api/auth/login                          email + password → seta cookie
POST /api/auth/logout                         destrói sessão
GET  /api/auth/me                             retorna usuário autenticado + role
POST /api/auth/esqueci-senha                  envia email com link de reset
POST /api/auth/resetar-senha                  token + email + nova senha
GET  /api/auth/verificar-email/{id}/{hash}    verifica email após convite
POST /api/auth/aceitar-convite                token + name + password → cria user + login
```

### Auth — autenticado
```
POST /api/auth/trocar-senha                   senha_atual + nova_senha (invalida outras sessões)
```

### Painel — tenant_owner e tenant_member
```
GET  /api/painel/loja               dados da loja do tenant autenticado
GET  /api/painel/produtos
POST /api/painel/produtos
PUT  /api/painel/produtos/{id}
DELETE /api/painel/produtos/{id}
GET  /api/painel/pedidos
PUT  /api/painel/pedidos/{id}/status
```

### Painel — tenant_owner apenas
```
PUT  /api/painel/loja               editar dados da loja
GET  /api/painel/analytics          métricas resumidas
GET  /api/painel/assinatura         dados do plano atual
GET  /api/painel/equipe             listar membros
POST /api/painel/equipe/convidar    enviar convite por email
DELETE /api/painel/equipe/{id}      remover membro
```

### Admin — super_admin apenas
```
GET  /api/admin/tenants                       listar todos os tenants
POST /api/admin/tenants                       criar tenant manualmente
PUT  /api/admin/tenants/{id}                  editar tenant
PUT  /api/admin/tenants/{id}/status           ativar / suspender tenant
GET  /api/admin/tenants/{id}/usuarios         usuários do tenant
POST /api/admin/convidar                      convidar colaborador para a plataforma
GET  /api/admin/metricas                      visão geral da plataforma
DELETE /api/admin/usuarios/{id}/sessoes       revogar todas as sessões do usuário
```

---

## Regras de negócio importantes

1. **Slug é imutável** após criação do tenant — é usado na URL pública
2. **Preço no order_item** deve ser o preço atual do produto no momento da compra, não referência
3. **Botão WhatsApp** gera link `https://wa.me/{whatsapp}?text=...` com mensagem pré-formatada incluindo nome do produto, preço e link
4. **Plano basic:** máximo 50 produtos ativos. Bloquear criação acima do limite
5. **Plano plus:** produtos ilimitados + checkout online (fase 4)
6. **Imagens** são enviadas para o Cloudflare R2 e a URL pública é salva no campo `images` do produto
7. **Todo evento de analytics** é assíncrono — usar queue do Laravel para não bloquear a requisição

---

## Storage de imagens — Cloudflare R2

### Estrutura de pastas no bucket

```
bucket/
├── tenants/
│   ├── {slug}/
│   │   ├── produtos/
│   │   │   ├── {uuid}-1.webp
│   │   │   └── {uuid}-2.webp
│   │   └── logo/
│   │       └── {uuid}.webp
```

### Regras de upload

- Nome do arquivo gerado com `Str::uuid()` — nunca usar nome original do usuário
- Converter para `webp` para economizar espaço (opcional, mas recomendado)
- Tamanho máximo: 2MB por imagem
- Tipos aceitos: `jpg`, `jpeg`, `png`, `webp`
- Máximo de 5 imagens por produto
- Ao deletar produto: deletar todas as imagens do R2
- Ao atualizar imagem: deletar a antiga antes de salvar a nova

### Caminho gerado no Laravel

```php
// produto
$path = "tenants/{$tenant->slug}/produtos/" . Str::uuid() . ".webp";

// logo da loja
$path = "tenants/{$tenant->slug}/logo/" . Str::uuid() . ".webp";

// upload
Storage::disk('r2')->put($path, $file);

// URL pública
$url = Storage::disk('r2')->url($path);
// salvar $url no campo images[] do produto
```

### Configuração do disco r2 no config/filesystems.php

```php
'r2' => [
    'driver'                  => 's3',
    'key'                     => env('AWS_ACCESS_KEY_ID'),
    'secret'                  => env('AWS_SECRET_ACCESS_KEY'),
    'region'                  => env('AWS_DEFAULT_REGION', 'auto'),
    'bucket'                  => env('AWS_BUCKET'),
    'url'                     => env('AWS_URL'),
    'endpoint'                => env('AWS_ENDPOINT'),
    'use_path_style_endpoint' => env('AWS_USE_PATH_STYLE_ENDPOINT', true),
    'visibility'              => 'public',
],
```

### Variáveis de ambiente necessárias

```env
AWS_ACCESS_KEY_ID=        # R2 Access Key ID
AWS_SECRET_ACCESS_KEY=    # R2 Secret Access Key
AWS_DEFAULT_REGION=auto
AWS_BUCKET=               # nome do bucket
AWS_ENDPOINT=https://{account_id}.r2.cloudflarestorage.com
AWS_URL=https://pub-{hash}.r2.dev  # URL pública do bucket
AWS_USE_PATH_STYLE_ENDPOINT=true
```

---

## Mensagem padrão do WhatsApp

Quando cliente clica em "Comprar via WhatsApp":

```
Olá! Tenho interesse no produto:

*{nome_do_produto}*
Preço: R$ {preco}

{url_do_produto}

Poderia me dar mais informações?
```

---

## Variáveis de ambiente necessárias (Laravel)

```env
APP_NAME="SaaS Brás"
APP_ENV=local
APP_KEY=
APP_DEBUG=true
APP_URL=http://localhost

DB_CONNECTION=pgsql
DB_HOST=postgres
DB_PORT=5432
DB_DATABASE=saas_bras
DB_USERNAME=postgres
DB_PASSWORD=secret

REDIS_HOST=redis
REDIS_PORT=6379

# Sanctum — domínios autorizados (SPA)
SANCTUM_STATEFUL_DOMAINS=localhost:3001,painel.seudominio.com
SESSION_DOMAIN=localhost
FRONTEND_URL=http://localhost:3001

# Cloudflare R2
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_DEFAULT_REGION=auto
AWS_BUCKET=
AWS_ENDPOINT=https://{account_id}.r2.cloudflarestorage.com
AWS_USE_PATH_STYLE_ENDPOINT=true

QUEUE_CONNECTION=redis

# Mail (convites)
MAIL_MAILER=smtp
MAIL_HOST=
MAIL_PORT=587
MAIL_USERNAME=
MAIL_PASSWORD=
MAIL_FROM_ADDRESS=noreply@seudominio.com
MAIL_FROM_NAME="SaaS Brás"
```

---

## Comandos úteis

```bash
# Subir ambiente de desenvolvimento
docker compose -f docker-compose.dev.yml up -d

# Rodar migrations
docker compose -f docker-compose.dev.yml exec laravel php artisan migrate

# Acessar container Laravel
docker compose -f docker-compose.dev.yml exec laravel bash

# Ver logs
docker compose -f docker-compose.dev.yml logs -f laravel

# Deploy produção na VPS
docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml exec laravel php artisan migrate --force
```

---

## Roadmap do MVP

### Fase 1 — Base + Auth (construir agora)
- [ ] Setup Laravel multi-tenant com trait `BelongsToTenant`
- [ ] Migrations: users, tenants, invitations, subscriptions, products, orders, order_items, product_events, sessions
- [ ] Seeders: super_admin + tenant piloto (loja do pai) + tenant_owner
- [ ] Instalar e configurar Laravel Sanctum (cookie SPA + Bearer)
- [ ] Middleware `CheckRole` para proteção por role
- [ ] Rotas de auth: login, logout, me
- [ ] Recuperação de senha: esqueci-senha + resetar-senha
- [ ] Verificação de email após convite
- [ ] Troca de senha com invalidação de sessões
- [ ] Fluxo de convite: email → token → aceitar-convite → login automático
- [ ] Revogação de sessões pelo super_admin
- [ ] Rotas admin: CRUD de tenants, métricas
- [ ] Rotas painel: CRUD de produtos

### Fase 2 — Loja pública (construir agora)
- [ ] Endpoint público da loja por slug
- [ ] Catálogo de produtos
- [ ] Página individual do produto
- [ ] Geração do link WhatsApp com mensagem
- [ ] Registro de pedido ao clicar no botão

### Fase 3 — Gestão (após validar com piloto)
- [ ] Painel de pedidos com filtro por status
- [ ] Atualização de status do pedido
- [ ] Dashboard de analytics básico

### Fase 4 — Pagamentos (após validar conversão)
- [ ] Checkout online
- [ ] Integração Mercado Pago
- [ ] Webhooks de pagamento
- [ ] Ativação automática de pedido após pagamento

### Fase 5 — SaaS (após ter 5+ lojistas)
- [ ] Planos de assinatura (basic / plus)
- [ ] Cobrança mensal
- [ ] Onboarding de novos lojistas

---

## Decisões técnicas tomadas

- **Laravel em vez de NestJS:** desenvolvedor já domina Laravel, ganho de velocidade no MVP
- **PostgreSQL em vez de MySQL:** melhor suporte a JSON e UUID nativos
- **Redis para filas:** eventos de analytics não bloqueiam a requisição principal
- **Cloudflare R2:** sem custo de egress, S3-compatible, CDN gratuita
- **Multi-tenant por slug na URL:** mais simples que subdomínio para fase 1, migrar depois se necessário
- **Next.js apenas no painel:** loja pública pode ser server-side no próprio Laravel com Blade ou API + Next, decidir na fase 2
- **Sanctum cookie-based para SPA:** mais seguro que JWT para painel web — token nunca exposto no JS. Bearer token disponível para mobile/integrações futuras
- **Role como enum na tabela users:** simples para o MVP, migrar para tabela de permissões (Spatie) se necessário no futuro
- **tenant_id null = super_admin:** elimina necessidade de tabela separada de admins no MVP