# 📋 PLANO DE AÇÃO — SaaS Brás

**Data da auditoria:** 2026-04-11  
**Status:** ⚠️ Sistema funcional mas com gaps importantes

---

## ✅ O QUE ESTÁ COMPLETO

### Backend — Laravel
- ✅ **Estrutura multi-tenant:** Trait `BelongsToTenant` implementado e em uso
- ✅ **Autenticação Sanctum:** Login, logout, esqueci-senha, resetar-senha, cadastro, aceitar convite
- ✅ **Models principais:** User, Tenant, Subscription, Product, Order, OrderItem, Invitation, ProductEvent, AIContentGeneration
- ✅ **Controllers completos:**
  - Auth: AuthController (8 endpoints)
  - Painel: ProdutoController, PedidoController, LojaController, EquipeController, AnalyticsController, AIConteudoController, ImagemController, PainelCheckoutController
  - Admin: AdminController, TenantController, UserController, MetricasController
  - Público: LojaPublicaController (catálogo, produtos, pedidos, eventos)
- ✅ **Middleware:** CheckRole funcionando (super_admin, tenant_owner, tenant_member)
- ✅ **Integração Mercado Pago (T4.1):**
  - MercadoPagoService com criarPreferencia() e getPayment()
  - PainelCheckoutController gera link de pagamento para pedidos
  - WebhookController processa notificações MP com validação de assinatura
  - Atualização automática de status do pedido (new → paid)
- ✅ **IA (OpenAI):**
  - AIConteudoController gera posts/anúncios
  - Suporta Instagram, Story, Anúncio Meta
  - 4 tons: divertido, profissional, urgente, informativo
  - Limite: 100 gerações/mês por tenant
  - Cache de 24h por prompt
- ✅ **Rotas bem organizadas:** `/api/auth`, `/api/painel`, `/api/admin`, `/api/{slug}` (público)
- ✅ **Jobs/Queue:** Redis configurado, NotificarPagamento, ProcessarEvento

### Frontend — Next.js 14
- ✅ **App Router:** Estrutura moderna com layouts aninhados
- ✅ **Layouts:**
  - `(auth)` → Login, cadastro, esqueci-senha, resetar-senha, convite
  - `painel` → Dashboard lojista com sidebar
  - `admin` → Painel super_admin
  - `[slug]` → Loja pública
- ✅ **Services completos:**
  - `api.ts` com interceptors CSRF e redirect 401
  - auth.ts, produtos.ts, pedidos.ts, checkout.ts, assinatura.ts, equipe.ts, conteudo.ts, analytics.ts, lojaPublica.ts
- ✅ **Páginas funcionais:**
  - Lojista: Dashboard, produtos (CRUD), pedidos, loja, equipe, perfil, assinatura
  - Admin: Tenants, métricas
  - Público: `/[slug]` (loja), `/[slug]/produtos`, `/[slug]/produtos/[slug]`
  - Checkout: `/pedido/[id]/sucesso`, `/pedido/[id]/erro`
- ✅ **Autenticação SPA:** Cookie Sanctum + CSRF token antes de POST/PUT/DELETE

### Infra — Docker
- ✅ **Serviços rodando:**
  - Laravel (PHP-FPM porta 9000)
  - Nginx (porta 8000)
  - PostgreSQL 16 (porta 5432)
  - Redis 7 (porta 6379)
  - Laravel Queue Worker
- ✅ **Volumes persistentes:** postgres_data, redis_data
- ✅ **Hot reload:** Backend com volumes mapeados

---

## ⚠️ O QUE ESTÁ PARCIAL (precisa ajuste)

### 1. **Bug crítico no AIConteudoController**
**Problema:**
```php
// linha 23 de AIConteudoController.php
if ($tenant->subscription_plan !== 'plus') {
```
Mas o model `Tenant` **não tem** o campo `subscription_plan`. O plano está em `Subscription->plan`.

**Solução:**
```php
$subscription = $tenant->activeSubscription;
if (!$subscription || !$subscription->isPlus()) {
    return response()->json(['message' => 'Disponível apenas no plano plus'], 403);
}
```

### 2. **Acesso ao checkout sem validação de plano no controller**
**Problema:**
`PainelCheckoutController` verifica `isPlus()` corretamente, mas não há um middleware reutilizável.

**Solução:**
Criar `app/Http/Middleware/EnsurePlusPlan.php` para usar em rotas que exigem plano pago.

### 3. **Frontend não roda no Docker**
**Problema:**
`docker-compose.dev.yml` não tem serviço `nextjs`. Frontend roda apenas localmente com `npm run dev`.

**Solução:**
Adicionar serviço Next.js no compose:
```yaml
nextjs:
  build:
    context: .
    dockerfile: docker/nextjs/Dockerfile.dev
  ports:
    - "3000:3000"
  volumes:
    - ./frontend:/app
    - /app/node_modules
  environment:
    - NEXT_PUBLIC_API_URL=http://nginx:8000
```

### 4. **Variáveis de ambiente separadas**
**Problema:**
- `backend/.env` com configs do Laravel
- `frontend/.env.local` com `NEXT_PUBLIC_API_URL`
- Não segue o padrão monorepo do prompt (`.env` único na raiz)

**Solução:**
- Criar `.env` na raiz com TODAS as variáveis
- Injetar via `env_file:` no docker-compose
- Passar `NEXT_PUBLIC_*` como `environment:` no serviço nextjs

### 5. **Cliente final não faz login para comprar**
**Problema:**
- Plano free: Cliente vai direto pro WhatsApp (OK, não precisa login)
- Plano plus: Cliente é redirecionado pro MP, mas **não há área "Meus Pedidos"** para clientes
- Endpoint `/api/orders/{id}` não existe para cliente acompanhar pedido

**Solução:**
- Criar controller `ClienteController` com rotas:
  - `GET /api/cliente/pedidos` (lista pedidos do cliente autenticado)
  - `GET /api/cliente/pedidos/{id}` (detalhe + status)
- Páginas frontend:
  - `/cliente/pedidos`
  - `/cliente/pedidos/{id}`

### 6. **Assinatura do lojista via MP não implementada**
**Problema:**
- `AssinaturaController` apenas mostra a assinatura atual
- Não existe endpoint para **criar** assinatura via MP Subscriptions
- Não existe controller para **upgrade** de basic → plus

**Solução:**
Implementar endpoints:
- `POST /api/painel/assinatura/assinar` → cria preferência MP Subscriptions
- `POST /api/webhook/mercadopago/subscription` → processa webhook de assinatura
- Atualizar `Subscription->plan` quando MP confirmar

---

## ❌ O QUE FALTA IMPLEMENTAR

### P1 — CRÍTICO (bloqueia funcionalidades principais)

#### 1. **Corrigir bug do AIConteudoController**
- **Impacto:** IA quebrada para todos os usuários plus
- **Tempo:** 5 minutos
- **Arquivos:** `backend/app/Http/Controllers/Painel/AIConteudoController.php`

#### 2. **Adicionar Next.js ao Docker**
- **Impacto:** Frontend roda fora do Docker, inconsistente com backend
- **Tempo:** 30 minutos
- **Arquivos:**
  - `docker-compose.dev.yml`
  - `docker/nextjs/Dockerfile.dev` (criar)

#### 3. **Unificar .env na raiz**
- **Impacto:** Configuração fragmentada, dificulta deploy
- **Tempo:** 20 minutos
- **Arquivos:**
  - `.env` (criar na raiz)
  - `docker-compose.dev.yml` (atualizar)
  - Remover `backend/.env` e `frontend/.env.local`

#### 4. **Implementar área do cliente final**
- **Impacto:** Cliente não consegue acompanhar pedido pós-compra
- **Tempo:** 2 horas
- **Arquivos:**
  - `backend/app/Http/Controllers/ClienteController.php` (criar)
  - `backend/routes/api.php` (adicionar rotas)
  - `frontend/app/cliente/pedidos/page.tsx` (criar)
  - `frontend/app/cliente/pedidos/[id]/page.tsx` (criar)
  - `frontend/services/clientePedidos.ts` (criar)

---

### P2 — CORE (funcionalidade principal do negócio)

#### 5. **Assinatura do lojista via Mercado Pago Subscriptions**
- **Impacto:** Lojista não consegue assinar plano plus pela plataforma
- **Tempo:** 4 horas
- **Funcionalidades:**
  - Criar preferência de assinatura MP
  - Webhook para processar renovação/cancelamento
  - Página de planos no frontend
  - Atualizar `Subscription` quando MP confirmar
- **Arquivos:**
  - `backend/app/Http/Controllers/Painel/AssinaturaController.php` (adicionar `store`)
  - `backend/app/Services/MercadoPagoService.php` (adicionar `criarAssinatura`)
  - `backend/app/Http/Controllers/WebhookController.php` (adicionar `subscription`)
  - `frontend/app/painel/assinatura/page.tsx` (adicionar botão "Assinar Plus")

#### 6. **Middleware de plano pago (`subscribed`)**
- **Impacto:** Sem guardrail reutilizável para recursos pagos
- **Tempo:** 30 minutos
- **Arquivos:**
  - `backend/app/Http/Middleware/EnsurePlusPlan.php` (criar)
  - `backend/app/Http/Kernel.php` (registrar middleware)
  - Aplicar em rotas: `/api/painel/pedidos/{id}/checkout`, `/api/painel/conteudo/gerar`

#### 7. **Model e migration Payment**
- **Impacto:** Não rastreia pagamentos individuais (só status no pedido)
- **Tempo:** 1 hora
- **Benefício:** Histórico de tentativas de pagamento, split de comissão, reconciliação
- **Campos:**
  - `order_id`, `mp_payment_id`, `status`, `amount`, `method`, `approved_at`

---

### P3 — DIFERENCIAL (melhora UX/marketing)

#### 8. **Link do WhatsApp personalizado por produto**
**Status:** ✅ Implementado no `LojaPublicaController->produto()`
Gera mensagem pré-formatada com nome, preço e link do produto.

#### 9. **Limite de produtos no plano basic**
**Status:** ❌ Não implementado
- **Solução:** Validar no `ProdutoController->store()`:
  ```php
  if ($subscription->isBasic() && $tenant->products()->count() >= 50) {
      return response()->json(['message' => 'Limite de 50 produtos atingido'], 422);
  }
  ```

#### 10. **Dashboard com métricas para lojista**
**Status:** ✅ Parcial — `AnalyticsController` existe, mas falta implementação do método `index()`

#### 11. **Domínio customizado (plano plus)**
**Status:** ❌ Não implementado
- **Solução:** Adicionar campo `custom_domain` em `tenants`, middleware para resolver por domínio

#### 12. **Notificação de pagamento via WhatsApp/Email**
**Status:** ⚠️ Job `NotificarPagamento` existe mas não implementado
- **Solução:** Implementar job para enviar mensagem ao lojista quando pedido for pago

#### 13. **Testes automatizados**
**Status:** ❌ Não existem
- **Criar:**
  - `tests/Feature/CheckoutTest.php`
  - `tests/Feature/WebhookTest.php`
  - `tests/Feature/SubscriptionTest.php`
  - `tests/Feature/AIConteudoTest.php`

---

## 🎯 ORDEM DE IMPLEMENTAÇÃO RECOMENDADA

### FASE 1 — Correções urgentes (1-2 horas)
1. ✅ **Corrigir bug AIConteudoController** → linha 23
2. ✅ **Criar middleware EnsurePlusPlan**
3. ✅ **Unificar .env na raiz + Docker Next.js**

### FASE 2 — Completar checkout (3-4 horas)
4. ✅ **Área do cliente final** (login, meus pedidos)
5. ✅ **Model Payment + migration**
6. ✅ **Implementar NotificarPagamento job**

### FASE 3 — Assinatura do lojista (4-5 horas)
7. ✅ **AssinaturaController->store()** (criar assinatura MP)
8. ✅ **MercadoPagoService->criarAssinatura()**
9. ✅ **WebhookController->subscription()** (webhook MP)
10. ✅ **Frontend: página de planos + checkout assinatura**

### FASE 4 — Polimento (2-3 horas)
11. ✅ **Limite de produtos plano basic**
12. ✅ **AnalyticsController->index()** (implementar métricas)
13. ✅ **Testes feature principais**

### FASE 5 — Diferenciais (futuro)
14. ⏭️ **Domínio customizado**
15. ⏭️ **Logs e monitoramento** (Sentry, DataDog)
16. ⏭️ **CI/CD** (GitHub Actions)

---

## 📊 RESUMO EXECUTIVO

| Categoria | Status |
|-----------|--------|
| **Backend Core** | ✅ 90% completo |
| **Frontend Core** | ✅ 85% completo |
| **Checkout MP (produtos)** | ✅ 100% completo (T4.1) |
| **Assinatura MP (lojista)** | ❌ 0% completo |
| **IA (OpenAI)** | ⚠️ 95% completo (bug crítico) |
| **Área do cliente** | ❌ 0% completo |
| **Infra Docker** | ⚠️ 75% completo (falta Next.js) |
| **Testes** | ❌ 0% completo |

---

## 🔧 COMANDOS ÚTEIS PARA VALIDAÇÃO

```bash
# 1. Verificar se backend está rodando
docker-compose -f docker-compose.dev.yml ps

# 2. Testar autenticação
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"password"}'

# 3. Testar checkout (plano plus)
./backend/TESTE_CHECKOUT.sh

# 4. Ver logs do webhook MP
tail -f backend/storage/logs/laravel.log | grep "Webhook MP"

# 5. Verificar rotas
docker exec -it saas-roupas-laravel-1 php artisan route:list

# 6. Rodar migrations
docker exec -it saas-roupas-laravel-1 php artisan migrate

# 7. Criar super admin
docker exec -it saas-roupas-laravel-1 php artisan db:seed --class=SuperAdminSeeder
```

---

## ⚠️ AVISOS IMPORTANTES

### Segurança
- ✅ CSRF token obrigatório em mutações
- ✅ Webhook MP valida assinatura
- ✅ Isolamento por tenant em todos os models
- ⚠️ Falta rate limiting em endpoints públicos (exceto `/api/{slug}` que tem `throttle:60,1`)

### Performance
- ✅ Cache de loja pública (5 min)
- ✅ Cache de geração IA (24h)
- ✅ Índices no banco (migration `create_indexes_migration`)
- ⚠️ Falta cache de produtos (catálogo)

### Compliance
- ⚠️ LGPD: Adicionar termos de uso + consentimento
- ⚠️ Email de confirmação: Rota existe mas não envia email
- ⚠️ Logs de audit: Não implementado

---

## 📝 NOTAS TÉCNICAS

### Diferenças entre o prompt e a implementação atual
| Prompt diz | Implementação atual | Ação |
|------------|---------------------|------|
| Planos: `free` e `pro` | Planos: `basic` e `plus` | ✅ OK (apenas nomenclatura diferente) |
| Roles: `super_admin`, `lojista`, `cliente` | Roles: `super_admin`, `tenant_owner`, `tenant_member` | ✅ OK (mais granular) |
| Tabela `Plan` separada | Plano dentro de `Subscription` | ✅ OK (mais simples) |
| `.env` único na raiz | `.env` separados | ❌ Corrigir (fase 1) |
| Next.js no Docker | Não está no compose | ❌ Adicionar (fase 1) |
| Cliente faz login para comprar | Cliente não precisa login | ⚠️ Implementar área cliente (fase 2) |
| Assinatura via MP | Não implementado | ❌ Implementar (fase 3) |

---

## ✅ APROVAÇÃO NECESSÁRIA

Este plano cobre **todas** as lacunas identificadas na auditoria.

**Próximo passo:** Você aprova este plano para iniciar a implementação?

**Ordem sugerida:**
1. FASE 1 (correções urgentes) — começar agora
2. FASE 2 (completar checkout) — essencial para produção
3. FASE 3 (assinatura lojista) — core do negócio
4. FASE 4 (polimento) — antes do lançamento
5. FASE 5 (diferenciais) — pós-lançamento

Posso começar pela **FASE 1** assim que você aprovar.
