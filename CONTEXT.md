# 📘 CONTEXT — Feirafy - SaaS Multi-tenant Laravel 11 + Next.js 14

## 🎯 Visão Geral

**Feirafy** - A Feira da Madrugada agora online!

SaaS multi-tenant para lojistas que permite:
- Criar loja online com URL personalizada (`feirafy.com.br/{slug}`)
- Gerenciar produtos, pedidos e equipe
- Vender via WhatsApp (Plano Basic) ou checkout online Mercado Pago (Plano Plus)
- Sistema de reviews e avaliações de clientes

---

## 🏗️ Arquitetura

### Backend: Laravel 11
- **API REST** com autenticação Sanctum (cookie SPA)
- **Multi-tenancy** via `tenant_id` em todas as tabelas relevantes
- **Trait `BelongsToTenant`** para escopo automático de queries
- **Jobs e Queues** via Redis para tarefas assíncronas (emails, analytics)
- **Storage** via Cloudflare R2 (S3-compatible)

### Frontend: Next.js 14 (App Router)
- **Server Components** + Client Components
- **Autenticação via cookies httpOnly** (Sanctum)
- **Três áreas distintas:**
  1. Painel do lojista (`/painel/*`)
  2. Loja pública (`/{slug}/*`)
  3. Admin (`/admin/*`)

### Banco de Dados: PostgreSQL
- **UUIDs** como chave primária em todas as tabelas principais
- **Soft deletes** em produtos
- **Índices otimizados** para queries frequentes

---

## 👥 Roles e Permissões

| Role             | Descrição                                    | Acesso                           |
|------------------|----------------------------------------------|----------------------------------|
| `super_admin`    | Administrador da plataforma                  | Gestão de tenants, métricas      |
| `tenant_owner`   | Proprietário da loja                         | Tudo do painel + equipe          |
| `tenant_member`  | Colaborador da loja                          | Produtos e pedidos (sem equipe)  |
| `customer`       | Cliente final (Plano Plus)                   | Área do cliente, checkout online |

---

## 🗂️ Schema do Banco de Dados

### Tabelas principais

#### `tenants`
- `id` (UUID, PK)
- `name` (varchar) — Nome da loja
- `slug` (varchar, unique) — URL da loja
- `whatsapp` (varchar, nullable)
- `instagram` (varchar, nullable)
- `logo` (varchar, nullable)
- `active` (boolean) — Loja ativa/desativada
- `plan` (enum: 'basic', 'plus')

#### `users`
- `id` (UUID, PK)
- `tenant_id` (UUID, FK → tenants)
- `name` (varchar)
- `email` (varchar, unique)
- `password` (varchar, hashed)
- `role` (enum: 'super_admin', 'tenant_owner', 'tenant_member')
- `active` (boolean)
- `email_verified_at` (timestamp, nullable)

#### `products`
- `id` (UUID, PK)
- `tenant_id` (UUID, FK → tenants)
- `name` (varchar)
- `slug` (varchar) — Único dentro do tenant
- `price` (decimal)
- `description` (text, nullable)
- `images` (jsonb) — Array de URLs
- `sizes` (jsonb) — Array de tamanhos (P, M, G, etc.)
- `stock` (integer)
- `active` (boolean)
- `deleted_at` (timestamp, nullable)

#### `orders`
- `id` (UUID, PK)
- `tenant_id` (UUID, FK → tenants)
- `customer_id` (UUID, FK → customers, nullable) — Apenas para Plano Plus
- `customer_name` (varchar)
- `customer_phone` (varchar)
- `status` (enum: 'new', 'paid', 'shipped', 'delivered', 'cancelled')
- `total` (decimal)

#### `order_items`
- `id` (UUID, PK)
- `order_id` (UUID, FK → orders)
- `product_id` (UUID, FK → products)
- `product_name` (varchar) — Snapshot do nome no momento da compra
- `price` (decimal) — Snapshot do preço
- `quantity` (integer)

#### `customers` (Plano Plus)
- `id` (UUID, PK)
- `name` (varchar)
- `email` (varchar, unique)
- `phone` (varchar, nullable)
- `password` (varchar, hashed)
- `email_verified_at` (timestamp, nullable)

#### `addresses` (Plano Plus)
- `id` (UUID, PK)
- `customer_id` (UUID, FK → customers)
- `tenant_id` (UUID, FK → tenants)
- `cep` (varchar)
- `rua` (varchar)
- `numero` (varchar)
- `complemento` (varchar, nullable)
- `bairro` (varchar)
- `cidade` (varchar)
- `estado` (varchar)
- `is_default` (boolean)

#### `reviews` (Plano Plus)
- `id` (UUID, PK)
- `tenant_id` (UUID, FK → tenants)
- `customer_id` (UUID, FK → customers)
- `product_id` (UUID, FK → products, nullable) — Review geral ou de produto
- `rating` (integer, 1-5)
- `comment` (text, nullable)
- `approved` (boolean) — Moderação pelo lojista
- `created_at` (timestamp)

#### `invitations`
- `id` (UUID, PK)
- `tenant_id` (UUID, FK → tenants)
- `email` (varchar)
- `role` (enum: 'tenant_member', 'tenant_owner')
- `token` (UUID, unique)
- `accepted_at` (timestamp, nullable)
- `expires_at` (timestamp)

#### `subscriptions`
- `id` (UUID, PK)
- `tenant_id` (UUID, FK → tenants)
- `plan` (enum: 'basic', 'plus')
- `status` (enum: 'active', 'cancelled', 'trial')
- `mp_subscription_id` (varchar, nullable) — ID da assinatura no Mercado Pago
- `expires_at` (timestamp, nullable)

#### `payments`
- `id` (UUID, PK)
- `order_id` (UUID, FK → orders)
- `status` (enum: 'pending', 'approved', 'rejected', 'cancelled')
- `amount` (decimal)
- `mp_preference_id` (varchar, nullable)
- `mp_payment_id` (varchar, nullable)

#### `product_events` (Analytics)
- `id` (UUID, PK)
- `tenant_id` (UUID, FK → tenants)
- `product_id` (UUID, FK → products)
- `action` (enum: 'view', 'whatsapp_click', 'cart_add')
- `created_at` (timestamp)

#### `ai_content_generations` (Feature IA)
- `id` (UUID, PK)
- `tenant_id` (UUID, FK → tenants)
- `prompt` (text)
- `result` (text)
- `created_at` (timestamp)

---

## 🔐 Autenticação

### Lojista e Admin
- **Sanctum SPA Cookie Authentication**
- Rota: `POST /api/auth/login` → retorna cookie httpOnly
- Frontend armazena **apenas no cookie** (não usa localStorage)
- Middleware: `auth:sanctum` + `role:tenant_owner,tenant_member`

### Cliente Final (Plano Plus)
- **Sanctum SPA Cookie Authentication** (separado do admin)
- Rota: `POST /api/{slug}/auth/login` → retorna cookie httpOnly
- Middleware: `auth:sanctum` + `customer` (garante que é Customer, não Admin)

---

## 🚀 Rotas Principais da API

### Auth (Lojista/Admin)
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `POST /api/auth/cadastro`
- `POST /api/auth/esqueci-senha`
- `POST /api/auth/resetar-senha`
- `POST /api/auth/trocar-senha`
- `POST /api/auth/aceitar-convite`

### Painel do Lojista
- `GET /api/painel/loja` — Info da loja
- `PUT /api/painel/loja` — Editar loja (apenas owner)
- `GET /api/painel/produtos` — Listar produtos
- `POST /api/painel/produtos` — Criar produto
- `GET /api/painel/produtos/{id}` — Ver produto
- `PUT /api/painel/produtos/{id}` — Editar produto
- `DELETE /api/painel/produtos/{id}` — Deletar produto
- `GET /api/painel/pedidos` — Listar pedidos
- `GET /api/painel/pedidos/{id}` — Ver pedido
- `PUT /api/painel/pedidos/{id}/status` — Atualizar status
- `GET /api/painel/equipe` — Listar equipe (apenas owner)
- `POST /api/painel/equipe/convidar` — Convidar membro (apenas owner)
- `DELETE /api/painel/equipe/{id}` — Remover membro (apenas owner)
- `GET /api/painel/analytics` — Dashboard de analytics (apenas owner)
- `GET /api/painel/assinatura` — Info da assinatura (apenas owner)

### Loja Pública
- `GET /api/{slug}` — Info da loja
- `GET /api/{slug}/produtos` — Catálogo de produtos (paginado)
- `GET /api/{slug}/produtos/{produtoSlug}` — Detalhes do produto
- `POST /api/{slug}/pedidos` — Criar pedido (WhatsApp flow)
- `POST /api/{slug}/eventos` — Registrar evento de analytics
- `GET /api/{slug}/reviews` — Listar reviews da loja
- `GET /api/{slug}/produtos/{produtoSlug}/reviews` — Reviews do produto

### Checkout Online (Plano Plus)
- `POST /api/{slug}/auth/registro` — Cadastro de customer
- `POST /api/{slug}/auth/login` — Login de customer
- `GET /api/{slug}/auth/me` — Info do customer logado
- `POST /api/{slug}/checkout/criar-preferencia` — Criar preferência Mercado Pago
- `GET /api/{slug}/minha-conta/pedidos` — Pedidos do customer
- `GET /api/{slug}/minha-conta/enderecos` — Endereços salvos
- `POST /api/{slug}/minha-conta/enderecos` — Salvar endereço
- `POST /api/{slug}/reviews` — Criar review (customer autenticado)

### Admin (Super Admin)
- `GET /api/admin/tenants` — Listar todos os tenants
- `POST /api/admin/tenants` — Criar tenant
- `GET /api/admin/tenants/{id}` — Ver tenant
- `PUT /api/admin/tenants/{id}` — Editar tenant
- `PUT /api/admin/tenants/{id}/status` — Ativar/desativar tenant
- `GET /api/admin/metricas` — Métricas gerais da plataforma
- `DELETE /api/admin/usuarios/{id}/sessoes` — Revogar sessões de um usuário

### Webhooks
- `POST /api/webhook/mercadopago` — Webhook de pagamentos
- `POST /api/webhook/mercadopago/subscription` — Webhook de assinaturas

---

## 🎨 Páginas do Frontend

### Autenticação
- `/login` — Login lojista/admin
- `/cadastro` — Cadastro de novo tenant
- `/convite?token=xxx` — Aceitar convite de equipe
- `/esqueci-senha` — Recuperar senha
- `/resetar-senha` — Resetar senha

### Painel do Lojista (`/painel/*`)
- `/painel` — Dashboard
- `/painel/produtos` — Listar produtos
- `/painel/produtos/novo` — Criar produto
- `/painel/produtos/{id}` — Editar produto
- `/painel/pedidos` — Listar pedidos
- `/painel/pedidos/{id}` — Detalhes do pedido
- `/painel/equipe` — Gestão de equipe (apenas owner)
- `/painel/loja` — Configurações da loja (apenas owner)
- `/painel/analytics` — Analytics (apenas owner)
- `/painel/assinatura` — Gerenciar assinatura (apenas owner)

### Loja Pública (`/{slug}/*`)
- `/{slug}` — Home da loja
- `/{slug}/produtos` — Catálogo completo
- `/{slug}/produtos/{produtoSlug}` — Página do produto
- `/{slug}/entrar` — Login de customer (Plano Plus)
- `/{slug}/checkout` — Checkout online (Plano Plus)
- `/{slug}/checkout/sucesso` — Confirmação de pagamento
- `/{slug}/checkout/erro` — Erro no pagamento
- `/{slug}/minha-conta/pedidos` — Pedidos do customer

### Admin (`/admin/*`)
- `/admin` — Dashboard admin
- `/admin/tenants` — Listar tenants
- `/admin/tenants/{id}` — Detalhes do tenant
- `/admin/metricas` — Métricas da plataforma

---

## 📦 Fluxos de Usuário

### 1. Jornada do Cliente Final (Plano Basic - WhatsApp)

1. Acessa `/{slug}` → vê produtos
2. Clica em "Comprar via WhatsApp" no produto
3. Sistema registra pedido no banco (`POST /api/{slug}/pedidos`)
4. Sistema abre WhatsApp com mensagem pré-formatada
5. Cliente finaliza compra via conversa no WhatsApp
6. Lojista atualiza status do pedido no painel

### 2. Jornada do Cliente Final (Plano Plus - Checkout Online)

1. Acessa `/{slug}` → vê produtos
2. Adiciona produtos ao carrinho
3. Clica em "Finalizar compra"
4. Sistema redireciona para `/entrar` se não estiver logado
5. Faz login ou cadastro
6. Preenche endereço de entrega
7. Clica em "Pagar com Mercado Pago"
8. Sistema cria preferência (`POST /api/{slug}/checkout/criar-preferencia`)
9. Redireciona para Mercado Pago
10. Após pagamento, webhook atualiza status do pedido
11. Cliente é redirecionado para página de sucesso

### 3. Jornada do Lojista

1. Cadastra loja em `/cadastro`
2. Faz login em `/login`
3. Cria produtos em `/painel/produtos/novo`
4. Configura WhatsApp em `/painel/loja`
5. Compartilha link `/{slug}` nas redes sociais
6. Recebe pedidos em `/painel/pedidos`
7. Atualiza status dos pedidos (new → paid → shipped → delivered)
8. (Opcional) Convida equipe em `/painel/equipe`

### 4. Jornada do Super Admin

1. Faz login em `/login`
2. Acessa `/admin/tenants`
3. Cria novos tenants
4. Monitora métricas em `/admin/metricas`
5. Revoga sessões de usuários quando necessário

---

## ⚙️ Configuração de Ambiente

### Variáveis Críticas

```bash
# Backend (.env)
APP_URL=http://localhost
FRONTEND_URL=http://localhost:3001
SANCTUM_STATEFUL_DOMAINS=localhost:3001
SESSION_DOMAIN=localhost
SESSION_SECURE_COOKIE=false  # true em produção HTTPS
CORS_ALLOWED_ORIGINS=http://localhost:3001

# Banco de dados
DB_CONNECTION=pgsql
DB_HOST=postgres
DB_PORT=5432
DB_DATABASE=feirafy

# Redis (queues e cache)
REDIS_HOST=redis
REDIS_PORT=6379
QUEUE_CONNECTION=redis
CACHE_STORE=redis

# Mercado Pago (Plano Plus)
MP_ACCESS_TOKEN=your_access_token
MP_PUBLIC_KEY=your_public_key
MP_WEBHOOK_SECRET=your_webhook_secret

# Cloudflare R2
AWS_ACCESS_KEY_ID=your_key
AWS_SECRET_ACCESS_KEY=your_secret
AWS_BUCKET=your_bucket
AWS_ENDPOINT=https://your_account.r2.cloudflarestorage.com

# OpenAI (Feature IA)
OPENAI_API_KEY=sk-xxx
```

### Frontend (.env.local)

```bash
NEXT_PUBLIC_API_URL=http://localhost:8000
```

---

## 🚀 Deploy

### Produção

1. **Backend:**
   - Rodar `php artisan migrate --force`
   - Rodar `php artisan db:seed --class=SuperAdminSeeder`
   - Configurar worker Redis: `php artisan queue:work redis --queue=default,emails,analytics`
   - Configurar cron: `* * * * * php artisan schedule:run`

2. **Frontend:**
   - Build: `npm run build`
   - Start: `npm start`

3. **Nginx:**
   - Proxy `/api` → Laravel (port 8000)
   - Proxy `/` → Next.js (port 3000)

---

## 🧪 Desenvolvimento

### Rodar localmente

```bash
# Backend
docker compose -f docker-compose.dev.yml up -d
docker compose exec laravel.test php artisan migrate:fresh --seed
docker compose exec laravel.test php artisan queue:work

# Frontend
cd frontend
npm install
npm run dev
```

### Seeders disponíveis

- `SuperAdminSeeder` — Cria super_admin
- `DevelopmentTenantSeeder` — Cria 2 tenants de teste (lojadopai, minhaloja)
- `TenantPilotoSeeder` — Tenant piloto para demos

---

## 📝 Notas Importantes

1. **Multi-tenancy via tenant_id:**
   - NUNCA faça query sem filtrar por tenant_id (exceto super_admin)
   - Use sempre o trait `BelongsToTenant` em models com tenant_id
   - O trait adiciona automaticamente `where('tenant_id', auth()->user()->tenant_id)`

2. **Sanctum Cookie:**
   - Frontend DEVE fazer `GET /sanctum/csrf-cookie` antes de cada POST/PUT/DELETE
   - Cookies são httpOnly (JavaScript não acessa)
   - SESSION_DOMAIN deve ser `.seudominio.com` em produção (com o ponto)

3. **Planos:**
   - **Basic:** Vendas via WhatsApp, sem checkout online
   - **Plus:** Checkout online, autenticação de customers, reviews, analytics avançado

4. **Estoque:**
   - Estoque é decrementado AUTOMATICAMENTE ao criar pedido (implementado)
   - Não há reserva de estoque durante navegação no carrinho
   - Se estoque acabar durante checkout, a criação do pedido falha

5. **Webhooks Mercado Pago:**
   - Devem estar configurados na conta Mercado Pago
   - URLs: `https://seudominio.com/api/webhook/mercadopago` e `/subscription`
   - Validar assinatura usando `MP_WEBHOOK_SECRET`

---

## 🐛 Bugs Conhecidos (CORRIGIDOS)

- ✅ **EquipeController não retornava convites pendentes** → Corrigido
- ✅ **EquipeController não listava tenant_owner** → Corrigido
- ✅ **Faltava validação de estoque antes de criar pedido** → Corrigido
- ✅ **Estoque não era decrementado ao criar pedido** → Corrigido
- ✅ **Credenciais AWS hardcoded no .env.example** → Corrigido

---

## 📚 Roadmap

### Implementado ✅
- [x] Multi-tenancy completo
- [x] CRUD de produtos com imagens
- [x] Fluxo de vendas via WhatsApp
- [x] Checkout online com Mercado Pago
- [x] Sistema de reviews e avaliações
- [x] Gestão de equipe com convites
- [x] Dashboard de analytics básico
- [x] Área do cliente (Plano Plus)
- [x] Moderação de reviews
- [x] Geração de conteúdo com IA

### Planejado 🚧
- [ ] Dashboard de analytics avançado (gráficos, conversão)
- [ ] Notificações por e-mail (pedidos, convites)
- [ ] Recuperação de carrinho abandonado
- [ ] Exportação de relatórios (PDF, Excel)
- [ ] Integrações com outros gateways de pagamento
- [ ] App mobile (React Native)

---

**Última atualização:** 19 de abril de 2026
