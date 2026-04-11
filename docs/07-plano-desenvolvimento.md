# Plano de Desenvolvimento — Codex + OpenRouter

> Cada tarefa começa verificando o que já existe antes de agir.
> Uma sessão nova por tarefa. Commit após cada tarefa concluída.

---

## Aliases configurados

```bash
codex-agent='codex --model openai/gpt-5.3-codex'    # execução, boilerplate, CRUD
codex-fast='codex --model deepseek/deepseek-v3'      # rascunhos rápidos
codex-heavy='codex --model deepseek/deepseek-r1'     # raciocínio pesado
codex-smart='codex --model anthropic/claude-sonnet-4-5' # lógica complexa, integrações
```

## Antes de começar — verificar configuração

```bash
echo $OPENAI_API_KEY    # deve mostrar sk-or-v1-...
echo $OPENAI_BASE_URL   # deve mostrar https://openrouter.ai/api/v1

# Se estiver vazio:
export OPENAI_API_KEY="sk-or-v1-SUA_CHAVE"
export OPENAI_BASE_URL="https://openrouter.ai/api/v1"
```

---

## Como usar o --approval-mode suggest

O `suggest` mostra o que o Codex pretende fazer antes de executar.

```
◆ Codex propõe:
  CREATE  backend/database/migrations/2024_01_01_create_tenants_table.php
  MODIFY  backend/routes/api.php

  Aprovar? [s = sim / n = não / v = ver diff / q = sair]
```

| Tecla | Ação |
|---|---|
| `s` | Executa essa ação e vai pra próxima |
| `n` | Pula essa ação (útil quando o arquivo já está correto) |
| `v` | Mostra o diff completo antes de decidir |
| `q` | Cancela tudo e sai |
| `a` | Aprova todas as restantes de uma vez (cuidado) |

**Regra:** use sempre `suggest`. Só use `auto` em pastas completamente vazias.

---

## Fluxo de cada tarefa

```bash
# 1. Raiz do projeto sempre
cd ~/d/SaaS-roupas

# 2. Cole o bloco COMANDO da tarefa no terminal
# 3. Para cada ação: s / n / v conforme necessário
# 4. Commit ao final
git add -A && git commit -m "feat: T1.x descricao"
```

---

## FASE 1 — Base + Auth

### T1.1 — Setup inicial Laravel + Docker
> 🤖 `codex-agent` — boilerplate, sem complexidade lógica

**COMANDO:**
```bash
cat > /tmp/tarefa.txt << 'CODEX'
VERIFICAÇÃO OBRIGATÓRIA: Antes de qualquer ação, leia e liste os arquivos existentes em:
- docker-compose.dev.yml
- docker/laravel/
- docker/nginx/
- backend/.env.example
Só crie ou modifique o que estiver faltando ou incorreto. Não sobrescreva o que já está correto.

TAREFA T1.1 — Docker + ambiente de desenvolvimento:
Stack: Laravel 11, PHP 8.3, PostgreSQL 16, Redis 7. Pasta do Laravel: backend/

1. docker-compose.dev.yml com serviços:
   - laravel: php-fpm 8.3, porta 9000, volume ./backend:/var/www
   - postgres: postgres:16, porta 5432, DB=saas_bras, user=postgres, pass=secret
   - redis: redis:7, porta 6379
   - nginx: porta 8000, proxy para laravel

2. docker/laravel/Dockerfile.dev:
   FROM php:8.3-fpm
   Instalar extensões: pdo_pgsql, redis, gd, zip, bcmath
   Instalar composer. Working dir: /var/www

3. docker/nginx/dev.conf:
   Listen 80. Root /var/www/public. try_files para Laravel.

4. backend/.env.example com variáveis:
   APP_NAME="SaaS Bras", APP_ENV=local, APP_KEY=, APP_DEBUG=true, APP_URL=http://localhost
   DB_CONNECTION=pgsql, DB_HOST=postgres, DB_PORT=5432, DB_DATABASE=saas_bras, DB_USERNAME=postgres, DB_PASSWORD=secret
   REDIS_HOST=redis, REDIS_PORT=6379
   SANCTUM_STATEFUL_DOMAINS=localhost:3001, SESSION_DOMAIN=localhost, SESSION_DRIVER=database
   FRONTEND_URL=http://localhost:3001
   AWS_ACCESS_KEY_ID=, AWS_SECRET_ACCESS_KEY=, AWS_DEFAULT_REGION=auto
   AWS_BUCKET=, AWS_ENDPOINT=, AWS_URL=, AWS_USE_PATH_STYLE_ENDPOINT=true
   QUEUE_CONNECTION=redis
   MAIL_MAILER=smtp, MAIL_HOST=, MAIL_PORT=587, MAIL_USERNAME=, MAIL_PASSWORD=
   MAIL_FROM_ADDRESS=noreply@seudominio.com, MAIL_FROM_NAME="SaaS Bras"
   MP_ACCESS_TOKEN=, MP_PUBLIC_KEY=, MP_WEBHOOK_SECRET=
   OPENAI_API_KEY=
CODEX

codex-agent --approval-mode suggest "$(cat /tmp/tarefa.txt)"
```

---

### T1.2 — Migrations
> 🤖 `codex-agent` — estrutural, repetitivo

**COMANDO:**
```bash
cat > /tmp/tarefa.txt << 'CODEX'
VERIFICAÇÃO OBRIGATÓRIA: Leia todos os arquivos em backend/database/migrations/.
Liste o que já existe. Só crie migrations que ainda não existem.
Se uma migration existir mas estiver incompleta, mostre o diff antes de modificar.

TAREFA T1.2 — Migrations (pasta: backend/database/migrations/):
Criar na ordem abaixo respeitando FKs. Todos os IDs são UUID.

1. create_tenants_table:
   id (uuid PK), name (varchar), slug (varchar unique), whatsapp (varchar),
   instagram (varchar), active (boolean default true), timestamps

2. create_users_table:
   id (uuid PK), tenant_id (uuid nullable FK tenants), name, email (unique),
   password, role (enum: super_admin,tenant_owner,tenant_member),
   email_verified_at (nullable), active (boolean default true), timestamps

3. create_subscriptions_table:
   id (uuid PK), tenant_id (FK), plan (enum: basic,plus),
   status (enum: active,inactive,trial), expires_at (timestamp), timestamps

4. create_invitations_table:
   id (uuid PK), tenant_id (FK), email, role (enum: tenant_owner,tenant_member default tenant_member),
   token (varchar unique), accepted_at (nullable), expires_at (timestamp), timestamps

5. create_products_table:
   id (uuid PK), tenant_id (FK), name, slug, price (decimal 10,2),
   description (text), images (json), stock (int default 0),
   active (boolean default true), timestamps, softDeletes

6. create_orders_table:
   id (uuid PK), tenant_id (FK), customer_name, customer_phone,
   status (enum: new,paid,shipped,delivered default new), total (decimal 10,2), timestamps

7. create_order_items_table:
   id (uuid PK), order_id (FK orders), product_id (FK products),
   product_name (varchar), price (decimal 10,2), quantity (int)

8. create_product_events_table:
   id (uuid PK), tenant_id (FK), product_id (FK),
   action (enum: view,whatsapp_click,checkout_start,purchase), timestamps

9. create_indexes_migration (migration separada):
   INDEX products(tenant_id, active)
   INDEX orders(tenant_id, status)
   INDEX product_events(tenant_id, created_at)
   UNIQUE INDEX products(tenant_id, slug)
CODEX

codex-agent --approval-mode suggest "$(cat /tmp/tarefa.txt)"
```

---

### T1.3 — Models + Trait BelongsToTenant
> 🧠 `codex-smart` — lógica de GlobalScope, delicado, erros aqui quebram tudo

**COMANDO:**
```bash
cat > /tmp/tarefa.txt << 'CODEX'
VERIFICAÇÃO OBRIGATÓRIA: Leia backend/app/Models/ e backend/app/Traits/.
Liste o que já existe. Só crie ou corrija o que estiver faltando ou errado.

TAREFA T1.3 — Models e Trait multi-tenant:

1. Criar backend/app/Traits/BelongsToTenant.php:
   - Aplica GlobalScope filtrando por tenant_id do usuário autenticado
   - Se auth()->user()->role === 'super_admin': ignora o scope (sem filtro)
   - Se não autenticado: não aplica scope (rotas públicas usam tenant por slug)
   - Implementar com bootBelongsToTenant + addGlobalScope

2. Criar Models em backend/app/Models/:
   Tenant: sem BelongsToTenant. hasMany: Product, Order, User, Subscription, Invitation.

   User: belongsTo Tenant (nullable). Sem BelongsToTenant.
         $keyType='string', $incrementing=false.

   Subscription: use BelongsToTenant. belongsTo Tenant.

   Invitation: use BelongsToTenant. belongsTo Tenant.
               Scope pendente(): accepted_at is null AND expires_at > now()

   Product: use BelongsToTenant. belongsTo Tenant. SoftDeletes.
            Scope active(): where active=true.
            Cast images para array.

   Order: use BelongsToTenant. belongsTo Tenant. hasMany OrderItem.

   OrderItem: SEM BelongsToTenant. belongsTo Order, belongsTo Product.

   ProductEvent: use BelongsToTenant. belongsTo Tenant, belongsTo Product.

Todos os models UUID: protected $keyType = 'string'; public $incrementing = false;
CODEX

codex-smart --approval-mode suggest "$(cat /tmp/tarefa.txt)"
```

---

### T1.4 — Seeders
> 🤖 `codex-agent` — geração de dados, sem lógica complexa

**COMANDO:**
```bash
cat > /tmp/tarefa.txt << 'CODEX'
VERIFICAÇÃO OBRIGATÓRIA: Leia backend/database/seeders/ e backend/database/factories/.
Liste o que já existe. Só crie o que faltar.

TAREFA T1.4 — Seeders para desenvolvimento local:

Criar Factories para: Tenant, User, Product, Order, OrderItem, Subscription.

Criar DatabaseSeeder em ordem:

1. super_admin:
   email: admin@plataforma.com, password: password, role: super_admin, tenant_id: null

2. Tenant lojadopai:
   slug: lojadopai, name: "Loja do Pai", whatsapp: 5511999999999, instagram: @lojadopai
   - Subscription: plan basic, status active, expires_at: +1 ano
   - tenant_owner: dono@lojadopai.com / password
   - tenant_member: funcionario@lojadopai.com / password
   - 10 produtos: 5 active=true, 5 active=false, prices entre 29.90 e 299.90
   - 5 pedidos com status variados, cada um com 1-3 order_items
     (copiar product_name e price do produto no momento do seed)

3. Tenant minhaloja:
   slug: minhaloja, name: "Minha Loja", whatsapp: 5511888888888
   - Mesma estrutura do lojadopai
CODEX

codex-agent --approval-mode suggest "$(cat /tmp/tarefa.txt)"
```

---

### T1.5 — Sanctum + Middleware CheckRole
> 🤖 `codex-agent` — configuração padrão do Laravel

**COMANDO:**
```bash
cat > /tmp/tarefa.txt << 'CODEX'
VERIFICAÇÃO OBRIGATÓRIA: Leia:
- backend/config/sanctum.php (se existir)
- backend/bootstrap/app.php
- backend/app/Http/Middleware/ (listar arquivos)
Só configure o que ainda não estiver feito.

TAREFA T1.5 — Sanctum e controle de acesso:

1. Sanctum (se não instalado):
   Registrar no composer.json e publicar config.
   config/sanctum.php: stateful_domains via env SANCTUM_STATEFUL_DOMAINS
   SESSION_DRIVER=database

2. Criar backend/app/Http/Middleware/CheckRole.php:
   Recebe roles: ->middleware('role:tenant_owner,tenant_member')
   if (!auth()->check()) return 401
   if (!in_array(auth()->user()->role, explode(',', $roles))) return 403

3. Registrar em backend/bootstrap/app.php (Laravel 11):
   ->withMiddleware(function (Middleware $middleware) {
       $middleware->alias(['role' => CheckRole::class]);
   })
CODEX

codex-agent --approval-mode suggest "$(cat /tmp/tarefa.txt)"
```

---

### T1.6 — AuthController
> 🧠 `codex-smart` — muitos fluxos de auth, lógica de sessão e tokens

**COMANDO:**
```bash
cat > /tmp/tarefa.txt << 'CODEX'
VERIFICAÇÃO OBRIGATÓRIA: Leia:
- backend/app/Http/Controllers/AuthController.php (se existir)
- backend/routes/api.php (rotas auth já registradas)
Só crie métodos e rotas que ainda não existirem.

TAREFA T1.6 — AuthController:

Criar backend/app/Http/Controllers/AuthController.php:

login: valida email+password. Auth::attempt(). Regenera sessão. Retorna user+role+tenant. 401 se falhar.
logout: Auth::guard('web')->logout(). Invalida sessão. Retorna 204.
me: retorna auth()->user() com tenant carregado.
esqueceuSenha: valida email. Password::sendResetLink(). Retorna 200 ou 422.
resetarSenha: recebe token+email+password+password_confirmation. Password::reset(). 200 ou 422.
verificarEmail: recebe {id}+{hash}. Verifica hash. Marca email_verified_at. Redireciona FRONTEND_URL/painel.
aceitarConvite: recebe token+name+password. Busca Invitation. Verifica expires_at e accepted_at null.
  Cria User com role e tenant_id da invitation. Marca accepted_at. Auth::login(). Retorna user+201.
trocarSenha (autenticado): recebe senha_atual+nova_senha+confirmacao.
  Hash::check(). Atualiza password. tokens()->delete(). Regenera sessão. Retorna 200.

Rotas em backend/routes/api.php:
POST /api/auth/login
POST /api/auth/logout
GET  /api/auth/me                              [auth:sanctum]
POST /api/auth/esqueci-senha
POST /api/auth/resetar-senha
GET  /api/auth/verificar-email/{id}/{hash}
POST /api/auth/aceitar-convite
POST /api/auth/trocar-senha                    [auth:sanctum]
CODEX

codex-smart --approval-mode suggest "$(cat /tmp/tarefa.txt)"
```

---

### T1.7 — AdminController (super_admin)
> 🤖 `codex-agent` — CRUD direto, sem lógica complexa

**COMANDO:**
```bash
cat > /tmp/tarefa.txt << 'CODEX'
VERIFICAÇÃO OBRIGATÓRIA: Leia backend/app/Http/Controllers/AdminController.php e routes/api.php.
Só crie o que não existir.

TAREFA T1.7 — AdminController para super_admin:

Criar backend/app/Http/Controllers/AdminController.php:

index (GET /api/admin/tenants): Tenant::with('subscription')->paginate(20). Sem filtro tenant.
store (POST /api/admin/tenants): Cria Tenant + Subscription trial 30 dias. Retorna 201.
update (PUT /api/admin/tenants/{id}): Atualiza name, whatsapp, instagram. Slug imutável — ignorar se enviado.
toggleStatus (PUT /api/admin/tenants/{id}/status): Alterna active. Retorna tenant atualizado.
usuarios (GET /api/admin/tenants/{id}/usuarios): User::where('tenant_id',$id)->get(). Sem scope global.
metricas (GET /api/admin/metricas): total_tenants, tenants_ativos, pedidos_hoje, total_pedidos.
revogarSessoes (DELETE /api/admin/usuarios/{id}/sessoes): tokens()->delete(). Retorna 204.

Middleware em todas: auth:sanctum, role:super_admin
CODEX

codex-agent --approval-mode suggest "$(cat /tmp/tarefa.txt)"
```

---

### T1.8 — Controllers do Painel (tenant)
> 🤖 `codex-agent` — CRUD + regra do limite basic, sem lógica crítica de segurança

**COMANDO:**
```bash
cat > /tmp/tarefa.txt << 'CODEX'
VERIFICAÇÃO OBRIGATÓRIA: Leia backend/app/Http/Controllers/Painel/ e routes/api.php.
Liste controllers e rotas já existentes. Só crie o que faltar.

TAREFA T1.8 — Controllers do painel do lojista (pasta Painel/):

PainelLojaController:
  show (GET /api/painel/loja): tenant do usuário com subscription.
  update (PUT /api/painel/loja): atualiza name, whatsapp, instagram, logo.
    Logo: upload R2 em tenants/{slug}/logo/{uuid}.webp. Max 2MB. [role:tenant_owner]

PainelProdutoController:
  index: Product::active()->paginate(20).
  show: Product::findOrFail($id).
  store: Valida campos + imagens (max 5, max 2MB, tipos jpg/jpeg/png/webp).
    REGRA PLANO: se basic E ativos >= 50 → 422 "Limite do plano atingido".
    Upload R2: tenants/{slug}/produtos/{uuid}.webp. Salvar URLs em images[].
  update: Atualiza campos. Nova imagem: deleta antiga do R2, salva nova.
  destroy: Deleta imagens do R2. Depois softDelete.

PainelPedidoController:
  index: Order::with('items')->filtrar por ?status=. Paginar 20.
  updateStatus: Valida enum. Atualiza. Retorna pedido.

PainelEquipeController [role:tenant_owner]:
  index: membros com role tenant_member do tenant.
  convidar: Cria Invitation (token Str::uuid(), expires_at +48h). Envia email FRONTEND_URL/convite?token=.
  destroy: Verifica tenant. Deleta user. 204.

PainelAnalyticsController [role:tenant_owner]:
  index: contagem views e whatsapp_clicks por produto (últimos 30 dias).

PainelAssinaturaController [role:tenant_owner]:
  show: subscription do tenant.

Middleware base em todas: auth:sanctum. Prefixo: /api/painel
CODEX

codex-agent --approval-mode suggest "$(cat /tmp/tarefa.txt)"
```

---

## FASE 2 — Loja Pública

### T2.1 — Endpoints públicos da loja
> 🤖 `codex-agent` — endpoints simples, lógica do link WhatsApp é direta

**COMANDO:**
```bash
cat > /tmp/tarefa.txt << 'CODEX'
VERIFICAÇÃO OBRIGATÓRIA: Leia backend/app/Http/Controllers/LojaPublicaController.php e routes/api.php.
Só crie o que não existir.

TAREFA T2.1 — Loja pública sem autenticação:

Criar backend/app/Http/Controllers/LojaPublicaController.php:

show (GET /api/{slug}):
  Cache 5min: Tenant::where('slug',$slug)->with('subscription')->first()
  404 se não existir ou active=false.

produtos (GET /api/{slug}/produtos):
  Produtos ativos do tenant. Paginar 20. Retornar id,name,slug,price,images,stock.

produto (GET /api/{slug}/produtos/{produtoSlug}):
  Buscar pelo slug. 404 se inativo.
  Gerar link WhatsApp:
    mensagem = "Olá! Tenho interesse no produto:\n\n*{name}*\nPreço: R$ {price}\n\n{url}\n\nPoderia me dar mais informações?"
    link = "https://wa.me/{whatsapp}?text=" . urlencode(mensagem)
  Retornar produto + whatsapp_link.

registrarPedido (POST /api/{slug}/pedidos):
  Body: { customer_name, customer_phone, items: [{product_id, quantity}] }
  Snapshot: copiar price e name do produto agora. Calcular total.
  Criar Order + OrderItems. Retornar 201.

registrarEvento (POST /api/{slug}/eventos):
  Body: { product_id, action }
  dispatch(new ProcessarEvento(...)). Retornar 202.

Rate limiting: throttle:60,1 nas rotas de leitura. throttle:10,1 no POST pedidos.
CODEX

codex-agent --approval-mode suggest "$(cat /tmp/tarefa.txt)"
```

---

### T2.2 — Job de Analytics
> 🤖 `codex-agent` — job simples, estrutura padrão do Laravel

**COMANDO:**
```bash
cat > /tmp/tarefa.txt << 'CODEX'
VERIFICAÇÃO OBRIGATÓRIA: Leia backend/app/Jobs/. Liste jobs existentes.

TAREFA T2.2 — Job assíncrono de analytics:

Criar backend/app/Jobs/ProcessarEvento.php:
  implements ShouldQueue. Conexão redis. Tries: 3.
  Constructor: tenant_id, product_id, action.
  handle(): validar action em [view,whatsapp_click,checkout_start,purchase].
    Validar product_id pertence ao tenant_id.
    ProductEvent::create([tenant_id, product_id, action]).

Adicionar ao docker-compose.dev.yml serviço laravel-queue:
  command: php artisan queue:work --sleep=3 --tries=3
  volumes: ./backend:/var/www
  depends_on: [redis, postgres]
CODEX

codex-agent --approval-mode suggest "$(cat /tmp/tarefa.txt)"
```

---

## FASE 3 — Gestão

### T3.1 — Analytics completo
> 🧠 `codex-smart` — queries otimizadas com groupBy e cálculo de taxa de conversão

**COMANDO:**
```bash
cat > /tmp/tarefa.txt << 'CODEX'
VERIFICAÇÃO OBRIGATÓRIA: Leia PainelAnalyticsController.php atual. Veja o que já retorna.

TAREFA T3.1 — Analytics completo no painel:

Atualizar PainelAnalyticsController@index para retornar:
{
  "produtos": [{ "product_id", "product_name", "views", "whatsapp_clicks", "taxa_conversao" }],
  "pedidos": { "hoje", "semana", "por_status": { "new", "paid", "shipped", "delivered" } }
}

Queries sem N+1:
  ProductEvent::select('product_id','action',DB::raw('count(*) as total'))
    ->where('tenant_id',$tenantId)->where('created_at','>=',now()->subDays(30))
    ->groupBy('product_id','action')->get()

  Order::select('status',DB::raw('count(*) as total'))
    ->where('tenant_id',$tenantId)->groupBy('status')->get()

Montar array de resposta em PHP após as queries. Sem queries adicionais.
CODEX

codex-smart --approval-mode suggest "$(cat /tmp/tarefa.txt)"
```

---

## FASE 4 — Pagamentos (Mercado Pago)

### T4.1 — Preferência de pagamento
> 🧠 `codex-smart` — integração com SDK externo, lógica de plano

**COMANDO:**
```bash
cat > /tmp/tarefa.txt << 'CODEX'
VERIFICAÇÃO OBRIGATÓRIA: Leia backend/app/Services/ e backend/app/Http/Controllers/Painel/.

TAREFA T4.1 — Integração Mercado Pago:

1. Adicionar ao composer.json: mercadopago/dx-php

2. Criar backend/app/Services/MercadoPagoService.php:
   Constructor: SDK::setAccessToken(env('MP_ACCESS_TOKEN'))
   criarPreferencia(Order $order):
     items: order->items com title=product_name, unit_price=price, quantity
     payer: { name: customer_name, phone: customer_phone }
     back_urls: success=FRONTEND_URL/pedido/{id}/sucesso, failure=FRONTEND_URL/pedido/{id}/erro
     notification_url: APP_URL/api/webhook/mercadopago
     external_reference: order->id
     Retornar { preference_id, checkout_url }

3. Criar PainelCheckoutController:
   store (POST /api/painel/pedidos/{id}/checkout):
     [auth:sanctum]. Verificar plan === 'plus'.
     Buscar Order do tenant. Chamar MercadoPagoService::criarPreferencia.
     Retornar { preference_id, checkout_url }.
CODEX

codex-smart --approval-mode suggest "$(cat /tmp/tarefa.txt)"
```

---

### T4.2 — Webhook do Mercado Pago
> 🧠 `codex-smart` — validação de assinatura, crítico para segurança financeira

**COMANDO:**
```bash
cat > /tmp/tarefa.txt << 'CODEX'
VERIFICAÇÃO OBRIGATÓRIA: Leia backend/app/Http/Controllers/WebhookController.php e routes/api.php.

TAREFA T4.2 — Webhook Mercado Pago:

1. Criar backend/app/Http/Controllers/WebhookController.php:
   mercadopago (POST /api/webhook/mercadopago): ROTA PÚBLICA.
     Verificar assinatura via header x-signature com MP_WEBHOOK_SECRET.
     Se type === 'payment' e status === 'approved':
       Buscar Order pelo external_reference.
       Atualizar order->status para 'paid'.
       dispatch(new NotificarPagamento($order->id)).
     Retornar 200 sempre (MP retenta se não receber 200).

2. Criar Job NotificarPagamento: loga pagamento confirmado.

3. Em bootstrap/app.php: adicionar /api/webhook/mercadopago na exceção de CSRF.

4. Registrar rota pública (fora do middleware auth) em routes/api.php.
CODEX

codex-smart --approval-mode suggest "$(cat /tmp/tarefa.txt)"
```

---

## FASE 5 — IA para Criação de Conteúdo

### T5.1 — Geração de posts e anúncios
> 🧠 `codex-smart` — integração OpenAI + cache + rate limit + verificação de plano

**COMANDO:**
```bash
cat > /tmp/tarefa.txt << 'CODEX'
VERIFICAÇÃO OBRIGATÓRIA: Leia backend/app/Http/Controllers/Painel/ e backend/database/migrations/.
Liste o que existe relacionado a AI ou conteúdo.

TAREFA T5.1 — IA para posts e anúncios (plano plus):

1. Migration create_ai_content_generations_table:
   id (uuid PK), tenant_id (FK), product_id (FK), tipo (varchar),
   tom (varchar), resultado (json), created_at timestamp

2. Model AIContentGeneration: use BelongsToTenant.

3. Criar backend/app/Http/Controllers/Painel/AIConteudoController.php:
   store (POST /api/painel/conteudo/gerar) [auth:sanctum, role:tenant_owner]:
     Verificar plan === 'plus'. Se não: 422 "Disponível apenas no plano plus".
     Body: { product_id, tipo (post_instagram|story|anuncio_meta), tom (divertido|profissional|urgente|informativo) }
     Limite mensal: count where tenant_id + whereMonth(now()) >= 100 → 422 "Limite mensal atingido".
     Cache: Cache::get("ai:{tenantId}:{productId}:{tipo}:{tom}") TTL 24h.
     Se não cacheado: POST https://api.openai.com/v1/chat/completions
       model: gpt-4o-mini
       system: "Você é especialista em marketing para lojistas brasileiros. Responda APENAS em JSON: { legenda, hashtags, copy_anuncio, cta }."
       user: "Loja: {nome}. Produto: {nome}, R${preco}, {descricao}. Tipo: {tipo}. Tom: {tom}."
     Salvar em ai_content_generations. Salvar cache. Retornar JSON.
CODEX

codex-smart --approval-mode suggest "$(cat /tmp/tarefa.txt)"
```

---

## Checklist de qualidade antes do piloto

```bash
# Auditar queries sem tenant_id
grep -r "::where\|::all\|::get\|::first" backend/app/Http/Controllers/ | grep -v "tenant_id\|findOrFail\|Auth::"

# Testar do zero
docker compose -f docker-compose.dev.yml exec laravel php artisan migrate:fresh --seed

# Health check
curl http://localhost:8000/api/health
```

- [ ] Queries filtram por tenant_id (grep acima não retorna falsos positivos)
- [ ] Slugs com unique constraint nas migrations
- [ ] Imagens do R2 deletadas no destroy do produto
- [ ] Limite 50 produtos plano basic funcionando
- [ ] Rate limiting nos endpoints públicos
- [ ] Queue worker no docker-compose.dev.yml e prod.yml
- [ ] migrate:fresh --seed funciona sem erros
- [ ] .env.example com todas as variáveis incluindo MP e OPENAI
- [ ] Webhook MP fora do CSRF middleware
- [ ] Convites expiram após 48h (validado no aceitar-convite)

---

## FASE FRONTEND — Cobertura dos endpoints faltantes

> Auditoria realizada em 2026-04-11. Cobertura atual: 85.4% (35/41 endpoints).
> Executar na ordem — TF1 é crítico pois pedidos públicos não estão sendo salvos no banco.

---

### TF1 — Integrar carrinho público com backend 🔴 CRÍTICO
> 🤖 `codex-agent` — chamada de API antes do redirect WhatsApp

**COMANDO:**
```bash
cat > /tmp/tarefa.txt << 'CODEX'
VERIFICAÇÃO OBRIGATÓRIA: Leia:
- frontend/components/loja/CartDrawer.tsx (fluxo atual do carrinho)
- frontend/services/lojaPublica.ts (funções existentes)
- frontend/hooks/useCarrinho.ts
Só modifique o que estiver faltando. Não quebre o fluxo WhatsApp existente.

TAREFA TF1 — Registrar pedido no backend antes de abrir WhatsApp:

1. Adicionar em frontend/services/lojaPublica.ts:
   registrarPedidoPublico(slug: string, dados: {
     customer_name: string,
     customer_phone: string,
     items: Array<{ product_id: string, quantity: number }>
   }): Promise<{ id: string }>
   → POST /api/{slug}/pedidos

2. Modificar frontend/components/loja/CartDrawer.tsx:
   No momento que o usuário clica em "Finalizar via WhatsApp":
   a) Chamar registrarPedidoPublico() com os itens do carrinho
   b) Se sucesso: abrir link WhatsApp normalmente (comportamento atual mantido)
   c) Se falhar: ainda abrir WhatsApp (não bloquear venda por erro de API)
   d) Mostrar loading no botão enquanto registra

Não alterar o formato da mensagem WhatsApp. Não quebrar o fluxo existente.
CODEX

codex-agent --approval-mode suggest "$(cat /tmp/tarefa.txt)"
```

---

### TF2 — Página de Assinatura 🟠 IMPORTANTE
> 🤖 `codex-agent` — página simples de exibição de dados

**COMANDO:**
```bash
cat > /tmp/tarefa.txt << 'CODEX'
VERIFICAÇÃO OBRIGATÓRIA: Leia:
- frontend/services/ (listar arquivos existentes)
- frontend/app/painel/layout.tsx (menu lateral, adicionar link)
- frontend/types/index.ts (tipo Subscription existente)
Só crie o que não existir.

TAREFA TF2 — Página de assinatura do tenant:

1. Criar frontend/services/assinatura.ts:
   getAssinatura(): Promise<Subscription>
   → GET /api/painel/assinatura

2. Criar frontend/app/painel/assinatura/page.tsx:
   Exibir:
   - Plano atual: basic ou plus (badge colorido)
   - Status: active / trial / inactive
   - Data de expiração formatada em pt-BR
   - Se trial: aviso "Seu período de teste termina em X dias"
   - Se inactive: aviso de suspensão
   Usar o mesmo padrão visual das outras páginas do painel (Tailwind).

3. Adicionar link "Assinatura" no menu lateral de frontend/app/painel/layout.tsx.
CODEX

codex-agent --approval-mode suggest "$(cat /tmp/tarefa.txt)"
```

---

### TF3 — IA para geração de conteúdo 🟠 DIFERENCIAL
> 🧠 `codex-smart` — UX complexa com modal, estados de loading e edição

**COMANDO:**
```bash
cat > /tmp/tarefa.txt << 'CODEX'
VERIFICAÇÃO OBRIGATÓRIA: Leia:
- frontend/app/painel/produtos/novo/page.tsx
- frontend/app/painel/produtos/[id]/page.tsx
- frontend/types/index.ts
Só crie o que não existir.

TAREFA TF3 — Botão "Gerar com IA" nos formulários de produto:

1. Criar frontend/services/conteudo.ts:
   gerarConteudo(dados: {
     product_id: string,
     tipo: 'post_instagram' | 'story' | 'anuncio_meta',
     tom: 'divertido' | 'profissional' | 'urgente' | 'informativo'
   }): Promise<{ legenda: string, hashtags: string[], copy_anuncio: string, cta: string }>
   → POST /api/painel/conteudo/gerar

2. Criar frontend/components/painel/ModalGerarConteudo.tsx:
   Props: product_id, onAplicar(legenda: string)
   - Selects para tipo e tom
   - Botão "Gerar" com loading
   - Exibe resultado: legenda, hashtags, copy_anuncio, cta
   - Botão "Aplicar descrição" → chama onAplicar com a legenda gerada
   - Botão "Gerar novamente"
   - Tratar erro 422 "Disponível apenas no plano plus" com mensagem amigável
   - Tratar erro 422 "Limite mensal atingido" com mensagem amigável

3. Adicionar botão "✨ Gerar com IA" em:
   - frontend/app/painel/produtos/novo/page.tsx (só exibir após salvar produto, pois precisa de product_id)
   - frontend/app/painel/produtos/[id]/page.tsx (sempre disponível, product_id já existe)
   Ao clicar: abrir ModalGerarConteudo. Ao aplicar: preencher campo description com a legenda.
CODEX

codex-smart --approval-mode suggest "$(cat /tmp/tarefa.txt)"
```

---

### TF4 — Checkout e páginas de retorno do Mercado Pago 🟡 MÉDIA
> 🤖 `codex-agent` — service + páginas de retorno simples

**COMANDO:**
```bash
cat > /tmp/tarefa.txt << 'CODEX'
VERIFICAÇÃO OBRIGATÓRIA: Leia:
- frontend/app/painel/pedidos/[id]/page.tsx
- frontend/services/pedidos.ts
- frontend/types/index.ts (tipo Order, Subscription)
Só crie o que não existir. Não recriar a página de pedido, apenas adicionar o botão.

TAREFA TF4 — Checkout Mercado Pago:

1. Criar frontend/services/checkout.ts:
   iniciarCheckout(pedidoId: string): Promise<{ preference_id: string, checkout_url: string }>
   → POST /api/painel/pedidos/{pedidoId}/checkout

2. Modificar frontend/app/painel/pedidos/[id]/page.tsx:
   Adicionar botão "💳 Gerar link de pagamento" SOMENTE se:
   - order.status === 'new'
   - tenant tem plano 'plus' (verificar via getMe() ou getAssinatura())
   Ao clicar: chamar iniciarCheckout(id) → redirecionar para checkout_url (window.location.href)
   Loading no botão enquanto aguarda. Tratar erro com mensagem amigável.
   Se plano basic: não exibir o botão (sem mensagem de erro).

3. Criar frontend/app/pedido/[id]/sucesso/page.tsx:
   Página pública (sem auth). Parâmetro: id do pedido via URL.
   Exibir: ícone ✅, "Pagamento confirmado!", "Seu pedido está sendo processado."
   Botão "Ver meus pedidos" → /painel/pedidos
   Mesmo padrão visual do projeto.

4. Criar frontend/app/pedido/[id]/erro/page.tsx:
   Página pública (sem auth).
   Exibir: ícone ❌, "Não foi possível processar o pagamento."
   Botão "Tentar novamente" → /painel/pedidos/{id}
   Botão secundário "Falar no WhatsApp" → abre wa.me do tenant (buscar via localStorage ou param).
CODEX

codex-agent --approval-mode suggest "$(cat /tmp/tarefa.txt)"
```

---

### TF5 — Convite de tenant pelo admin 🟡 MÉDIA
> 🤖 `codex-agent` — modal simples em página existente

**COMANDO:**
```bash
cat > /tmp/tarefa.txt << 'CODEX'
VERIFICAÇÃO OBRIGATÓRIA: Leia:
- frontend/app/admin/tenants/page.tsx
- frontend/services/tenants.ts
Só adicione o que faltar. Não recriar a página.

TAREFA TF5 — Convite de novo tenant pelo super_admin:

1. Adicionar em frontend/services/tenants.ts:
   convidarTenant(email: string): Promise<void>
   → POST /api/admin/convidar  body: { email }

2. Modificar frontend/app/admin/tenants/page.tsx:
   Adicionar botão "+ Convidar Tenant" no topo da página.
   Ao clicar: abrir modal inline com:
   - Campo email
   - Botão "Enviar convite" com loading
   - Sucesso: fechar modal + toast "Convite enviado para {email}"
   - Erro: exibir mensagem de erro
CODEX

codex-agent --approval-mode suggest "$(cat /tmp/tarefa.txt)"
```

---

### TF6 — Página de troca de senha 🟢 BAIXA
> 🤖 `codex-agent` — formulário simples

**COMANDO:**
```bash
cat > /tmp/tarefa.txt << 'CODEX'
VERIFICAÇÃO OBRIGATÓRIA: Leia:
- frontend/services/auth.ts (verificar se trocarSenha() existe)
- frontend/app/painel/layout.tsx (menu lateral)
Só crie o que não existir.

TAREFA TF6 — Página de troca de senha no painel:

1. Se não existir em services/auth.ts, adicionar:
   trocarSenha(dados: { senha_atual: string, nova_senha: string, nova_senha_confirmation: string }): Promise<void>
   → POST /api/auth/trocar-senha

2. Criar frontend/app/painel/perfil/page.tsx:
   Seção "Alterar senha" com campos:
   - Senha atual (input password)
   - Nova senha (input password, mínimo 8 caracteres)
   - Confirmar nova senha (input password)
   - Botão "Salvar" com loading
   - Sucesso: toast "Senha alterada com sucesso"
   - Erro 422: exibir mensagens de validação do backend
   Usar mesmo padrão visual do painel.

3. Adicionar link "Perfil" no menu lateral de frontend/app/painel/layout.tsx.
CODEX

codex-agent --approval-mode suggest "$(cat /tmp/tarefa.txt)"
```

---

### TF7 — Página de verificação de email 🟢 BAIXA
> 🤖 `codex-agent` — página estática de feedback

**COMANDO:**
```bash
cat > /tmp/tarefa.txt << 'CODEX'
VERIFICAÇÃO OBRIGATÓRIA: Leia frontend/app/(auth)/ — listar páginas existentes.
Só crie o que não existir.

TAREFA TF7 — Página de feedback de verificação de email:

Criar frontend/app/(auth)/verificar-email/page.tsx:
  A URL de verificação do backend redireciona para FRONTEND_URL/painel após sucesso.
  Esta página serve para o caso de erro (link inválido ou expirado).

  Ler parâmetros da URL: ?status=sucesso ou ?status=erro&motivo=...
  
  Se sucesso (ou sem parâmetro de erro):
    Ícone ✅, "E-mail verificado com sucesso!"
    Botão "Ir para o painel" → /painel

  Se erro:
    Ícone ❌, "Link inválido ou expirado."
    Texto: "Solicite um novo convite ao administrador da sua loja."
    Botão "Voltar ao login" → /login

  Usar mesmo padrão visual das outras páginas de auth.
CODEX

codex-agent --approval-mode suggest "$(cat /tmp/tarefa.txt)"
```

---

## Checklist Frontend (após TF1-TF7)

```bash
# Build sem erros
cd frontend && npm run build

# Verificar cobertura
grep -r "registrarPedidoPublico" frontend/components/ --include="*.tsx"
grep -r "getAssinatura" frontend/app/ --include="*.tsx"
grep -r "gerarConteudo" frontend/app/ --include="*.tsx"
grep -r "iniciarCheckout" frontend/app/ --include="*.tsx"
grep -r "trocarSenha" frontend/app/ --include="*.tsx"
```

- [ ] TF1 — Carrinho registra pedido antes do WhatsApp
- [ ] TF2 — Página de assinatura no painel
- [ ] TF3 — Botão "Gerar com IA" nos formulários de produto
- [ ] TF4 — Checkout MP + páginas sucesso/erro
- [ ] TF5 — Convite de tenant pelo admin
- [ ] TF6 — Página de troca de senha
- [ ] TF7 — Página de verificação de email
- [ ] npm run build passa sem erros após todas as tarefas