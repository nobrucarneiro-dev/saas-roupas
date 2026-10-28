# AUDITORIA DE SEGURANÇA — PRONTIDÃO PARA PRODUÇÃO

**Data original:** 2026-04-23  
**Última contextualização:** 2026-09-29
**Auditor:** Claude Code (Sonnet 4.6)  
**Stack atual:** Next.js 16 + Laravel 12 + PostgreSQL + Redis + Cloudflare R2 + Mercado Pago  
**Branch:** main

---

## RESUMO EXECUTIVO

> **Atualização de 05/09/2026:** os itens críticos de webhook, URL de notificação, CORS e bind mount do `.env` descritos abaixo foram corrigidos. A suíte automatizada passou com 47 testes/171 asserções. O documento abaixo permanece como histórico da auditoria original; o status consolidado e as pendências vigentes estão em [PLANO_ACAO.md](PLANO_ACAO.md). O projeto continua sem liberação para produção até a conclusão dos itens P0.

> **Contextualização de 28/09/2026:** este arquivo continua sendo um registro histórico e o checklist abaixo não representa o estado atual item a item. Também foram implementados filtro de tenant no produto, retorno 401 no middleware de cliente, notificação/páginas próprias de recuperação de senha do comprador, rate limit composto no login e infraestrutura de produção com healthchecks. A evidência mais recente registra 64 testes/251 asserções. Permanecem bloqueadores operacionais: rotação/verificação de segredos, validação sandbox das integrações, idempotência de criação do pedido, E2E, backup/restauração, rollback e revisão final de autorização. Use [PLANO_ACAO.md](PLANO_ACAO.md) como checklist vigente.

> **Contextualização de 29/09/2026:** foram adicionados os perfis de moda, artesanato, autopeças e cosméticos/perfumes e a venda no balcão com estoque compartilhado. A suíte backend passou com 68 testes/276 asserções. A frente de caixa atual não processa pagamento nem documento fiscal; uma futura integração NFC-e/SAT/TEF exigirá revisão específica de segurança, disponibilidade e conformidade. Os bloqueadores vigentes continuam centralizados em [PLANO_ACAO.md](PLANO_ACAO.md).

O projeto tem uma base sólida: Sanctum corretamente configurado para cookie-based SPA, CSRF com interceptor no frontend, CORS restrito, throttling nas rotas críticas, session regeneration no login, isolamento de tenant nos controllers principais, e logs de auditoria consistentes.

**Porém, existem problemas que bloqueiam a ida para produção.** Os mais graves são: `APP_DEBUG=true` no `.env.production`, o webhook de assinaturas sem verificação de assinatura (endpoint aberto para fraude), a `webhook_secret` não mapeada no `config/services.php` (inutilizando todo o processamento de pagamento via webhook), a URL de notificação do Mercado Pago apontando para o frontend, e o CORS do Nginx anulando as restrições do Laravel.

**Veredicto:** NÃO subir para produção sem corrigir os 8 itens críticos listados abaixo.

---

## 1. MAPEAMENTO GERAL

### Backend (Laravel 11 na auditoria original; Laravel 12 atualmente)
| Tipo | Arquivos |
|------|----------|
| Rotas | `backend/routes/api.php` |
| Auth | `Auth/AuthController`, `CustomerAuth/CustomerAuthController` |
| Painel | `Painel/{ProdutoController, PedidoController, ImagemController, AssinaturaController, LojaController, AnalyticsController, EquipeController, AIConteudoController, ReviewModerationController, PainelCheckoutController}` |
| Público | `Publico/{CatalogoController, CepController, EventoController, LojaPublicaController, PedidoPublicoController, ReviewController}` |
| Customer | `CustomerArea/{CustomerAddressController, CustomerOrderController}` |
| Pagamento | `CheckoutController`, `WebhookController` |
| Middlewares | `SecurityHeaders`, `CheckRole`, `EnsureUserIsActive`, `EnsurePlusPlan`, `EnsureAuthenticatedCustomer` |
| Config | `sanctum.php`, `cors.php`, `session.php`, `auth.php`, `filesystems.php`, `services.php` |

### Frontend (Next.js)
| Tipo | Arquivos |
|------|----------|
| Auth | `services/modules/auth.ts`, `hooks/useAuth.ts`, `hooks/useCustomerAuth.ts` |
| Cliente | `services/customerAuth.ts`, `hooks/useCustomerAuth.ts` |
| HTTP | `services/apiClient.ts` (único cliente — correto) |
| Checkout | `hooks/useCheckout.ts`, `services/checkout.ts` |

---

## 2. PROBLEMAS CRÍTICOS (bloqueiam produção)

---

### CRÍTICO 1 — APP_DEBUG=true em produção
**Arquivo:** `.env.production` (linha 6)  
**Risco:** Qualquer erro PHP/Laravel expõe stack trace completo, caminhos de arquivo internos, variáveis de sessão e configurações da aplicação diretamente para o usuário/atacante.

**Como corrigir:**
```env
APP_DEBUG=false
LOG_LEVEL=error   # ou warning — nunca debug em produção
```

---

### CRÍTICO 2 — Webhook de assinaturas sem verificação de assinatura
**Arquivo:** `backend/app/Http/Controllers/WebhookController.php` (método `subscription()`, linha 146)  
**Risco:** Qualquer pessoa pode enviar um POST para `/api/webhook/mercadopago/subscription` com um `preapproval_id` arbitrário e ativar, cancelar ou pausar assinaturas de qualquer tenant, sem necessidade de autenticação.

O método `mercadopago()` chama `verificarAssinatura()`. O método `subscription()` não chama. É um esquecimento que abre uma brecha crítica de fraude.

**Como corrigir:**
```php
public function subscription(Request $request)
{
    $signature    = $request->header('x-signature');
    $webhookSecret = config('services.mercadopago.webhook_secret');

    if (! $this->verificarAssinatura($request, $signature, $webhookSecret)) {
        Log::warning('Webhook MP Subscription: assinatura inválida', [
            'ip' => $request->ip(),
        ]);
        return response()->json(['status' => 'ok'], 200);
    }

    // ... restante do código
}
```

---

### CRÍTICO 3 — webhook_secret não mapeado em config/services.php (webhooks de pagamento silenciosamente quebrados)
**Arquivo:** `backend/config/services.php` (bloco `mercadopago`, linha 38)  
**Risco:** `config('services.mercadopago.webhook_secret')` retorna `null` porque a chave não existe no array. O método `verificarAssinatura()` retorna `false` quando `!$secret`. Resultado: **todos os webhooks de pagamento são rejeitados silenciosamente em produção**, mesmo com `MP_WEBHOOK_SECRET` corretamente configurado no `.env`. Pedidos nunca terão status atualizado para `paid` via webhook.

**Como corrigir:**
```php
// config/services.php
'mercadopago' => [
    'access_token'   => env('MP_ACCESS_TOKEN'),
    'public_key'     => env('MP_PUBLIC_KEY'),
    'webhook_secret' => env('MP_WEBHOOK_SECRET'),  // ← esta linha está faltando
],
```
E definir `MP_WEBHOOK_SECRET` com o valor real no `.env.production`.

---

### CRÍTICO 4 — notification_url aponta para o frontend, não para o backend
**Arquivo:** `backend/app/Http/Controllers/CheckoutController.php` (linha 354)  
**Risco:** O Mercado Pago tentará notificar `https://feirafy.com.br/api/webhooks/mercadopago` (frontend Next.js). Essa rota não existe no Next.js. Webhooks de pagamento não serão entregues e pedidos não serão atualizados automaticamente.

Há também uma inconsistência: `/api/webhooks/` (plural) no payload vs `/api/webhook/` (singular) nas rotas.

**Como corrigir:**
```php
// Linha 354 — usar APP_URL (backend), não frontend_url
$backendUrl = rtrim(config('app.url'), '/');
$payload['notification_url'] = "{$backendUrl}/api/webhook/mercadopago";
```

---

### CRÍTICO 5 — CORS do Nginx anula restrições do CORS do Laravel
**Arquivo:** `docker/nginx/prod.conf` (linhas 55-63 e 69-72)  
**Risco:** O Nginx adiciona `Access-Control-Allow-Origin: $http_origin` (ecoa qualquer origem) para todas as requisições PHP — antes e independentemente do middleware CORS do Laravel. Isso efetivamente torna a API acessível de qualquer origem, tornando inútil a configuração em `cors.php` que restringe a `feirafy.com.br`.

**Como corrigir:** Remover os headers CORS do Nginx e deixar o Laravel gerenciar exclusivamente:
```nginx
# No Nginx: remover TODOS os add_header Access-Control-* dentro de location /
# e location ~ \.php$
# O Laravel já gerencia CORS via config/cors.php e HandleCors middleware
```

---

### CRÍTICO 6 — Credenciais de produção no arquivo backend/.env (montado como .env em produção)
**Arquivo:** `backend/.env`  
**Risco:** O `docker-compose.prod.yml` monta `./backend/.env:/var/www/.env` dentro do container de produção. Esse arquivo contém `APP_ENV=local`, `APP_DEBUG=true`, senha de banco de dados de produção real (`Ac7X87M3YA80Q90pvW950x896N4tR35h`), chaves reais do R2, e token de teste do Mercado Pago. Em produção, o Laravel lerá este arquivo, sobrepondo variáveis indevidamente.

O comportamento real depende da ordem de resolução do Dotenv vs variáveis de processo do `env_file`. Esta ambiguidade é perigosa.

**Como corrigir:**
1. `backend/.env` deve conter apenas configurações de desenvolvimento local (sem credenciais de produção).
2. Em `docker-compose.prod.yml`, remover o volume mount de `.env` ou garantir que o arquivo montado seja `.env.production` com as configurações corretas:
```yaml
volumes:
  - ./.env.production:/var/www/.env  # usar o arquivo correto
```
3. Nunca colocar senha de banco de produção em `backend/.env`.

---

### CRÍTICO 7 — MP_WEBHOOK_SECRET e MP_ACCESS_TOKEN de produção com placeholders no .env.production
**Arquivo:** `.env.production` (linhas 82-84)  
**Risco:** Os valores `APP-SEU_ACCESS_TOKEN_PRODUCAO_AQUI` e `sua_webhook_secret_aqui` são placeholders. Se o `.env.production` for enviado para produção sem alterar esses valores, pagamentos falharão completamente.

**Como corrigir:** Antes do deploy, substituir todos os placeholders por valores reais da conta Mercado Pago de produção:
- `MP_ACCESS_TOKEN` → access token de produção (começa com `APP_USR-`)
- `MP_PUBLIC_KEY` → public key de produção
- `MP_WEBHOOK_SECRET` → segredo configurado no painel do Mercado Pago
- `PAYMENT_PROVIDER=mercadopago` (verificar se está correto — não aparece no .env.production)

---

### CRÍTICO 8 — TRUSTED_PROXIES=* permite spoofing de IP
**Arquivo:** `.env.production` (linha 95)  
**Risco:** Confiar em qualquer proxy (`*`) permite que um atacante falsifique o header `X-Forwarded-For`, contornando rate limiting e detecções baseadas em IP (logs de auditoria ficam com IPs falsos). Também pode afetar a geração de URLs HTTPS.

**Como corrigir:**
```env
# Apenas o IP real do load balancer/Cloudflare (se aplicável)
TRUSTED_PROXIES=172.16.0.0/12  # range interno do Docker
# Se estiver atrás do Cloudflare: adicionar ranges de IP do Cloudflare
```

---

## 3. PROBLEMAS IMPORTANTES (corrigir antes ou logo após o deploy)

---

### IMPORTANTE 1 — ProdutoController.show() não isola por tenant
**Arquivo:** `backend/app/Http/Controllers/Painel/ProdutoController.php` (linha 48)  
**Risco:** Um usuário autenticado pode visualizar produtos de outros tenants passando qualquer UUID de produto válido.

```php
// Problema atual:
$produto = Product::findOrFail($id);

// Correção:
$produto = Product::where('tenant_id', $request->user()->tenant_id)->findOrFail($id);
```

---

### IMPORTANTE 2 — Chaves SSL privadas no diretório do projeto
**Arquivo:** `docker/nginx/ssl/fullchain.pem` e `docker/nginx/ssl/privkey.pem`  
**Risco:** Arquivos de certificado SSL (incluindo chave privada) existem no diretório do projeto. Embora `docker/nginx/ssl/` esteja no `.gitignore`, se esses arquivos foram adicionados ao git antes da regra, podem estar no histórico do repositório.

**Como verificar:**
```bash
git log --all --full-history -- docker/nginx/ssl/privkey.pem
```
Se aparecer algum commit, revogar o certificado imediatamente e gerar um novo.

---

### IMPORTANTE 3 — Customer.sendPasswordResetNotification() ignora URL customizada
**Arquivo:** `backend/app/Models/Customer.php` (linhas 67-72)  
**Risco:** O código constrói uma URL customizada (linha 68-69) mas depois usa `ResetPassword` padrão do Laravel, que usa sua própria URL — a URL customizada é descartada. Clientes que solicitam reset de senha recebem link para uma rota inexistente.

**Como corrigir:**
```php
public function sendPasswordResetNotification($token): void
{
    $frontendUrl = rtrim(config('app.frontend_url', 'https://feirafy.com.br'), '/');
    $url = "{$frontendUrl}/cliente/resetar-senha?token={$token}&email=" . urlencode($this->email);

    $this->notify(new \Illuminate\Auth\Notifications\ResetPassword($token));
    // ↑ Essa notificação padrão ignora $url — precisa de uma notificação customizada
}
```
**Solução:** Criar uma `CustomerResetPasswordNotification` que use a URL customizada.

---

### IMPORTANTE 4 — Rate limiting muito permissivo no login de customers
**Arquivo:** `backend/routes/api.php` (linha 149)  
**Risco:** As rotas de autenticação de customer usam `throttle:60,1` (60 req/min). Para autenticação, isso permite ataques de força bruta. O login de admin usa `throttle:auth.login` que é mais restrito.

**Como corrigir:**
```php
Route::prefix('{slug}/auth')->middleware('throttle:5,1')->group(function () {
    Route::post('/registro', ...);
    Route::post('/login', ...)->middleware('throttle:auth.login');
    // ...
});
```

---

### IMPORTANTE 5 — SESSION_DRIVER=database pode ser problema em múltiplos containers
**Arquivo:** `.env.production` (linha 37)  
**Risco:** Com `SESSION_DRIVER=database`, as sessões ficam no PostgreSQL. Se o projeto escalar com múltiplos containers Laravel (ou Laravel + Laravel-Queue rodando em paralelo), as sessões ainda são compartilhadas via banco, o que funciona — mas o Redis já está disponível e é mais performático para sessões. O queue worker em particular não precisa de sessão, mas o scheduler sim.

**Recomendação:** Mudar para `SESSION_DRIVER=redis` em produção para melhor desempenho e facilitar eventual scaling.

---

### IMPORTANTE 6 — Senha Gmail em texto puro e conta pessoal como remetente de email
**Arquivo:** `.env.production` (linhas 73-75)  
**Risco:** `MAIL_USERNAME=bruno.carneiro977@gmail.com` é uma conta pessoal usada como remetente transacional. Senhas de aplicativo Gmail podem ser revogadas e a conta pode ter limites de envio. Em produção, usar um serviço transacional (Resend, SendGrid, Postmark) é obrigatório para deliverability.

**Adicionalmente:** `MAIL_FROM_ADDRESS=noreply@feirafy.com.br` diverge do domínio da conta Gmail, o que pode causar problemas de deliverability (SPF/DKIM).

---

### IMPORTANTE 7 — items.*.size ausente na validação do checkout
**Arquivo:** `backend/app/Http/Controllers/CheckoutController.php` (linha 61-81)  
**Risco:** A validação do checkout não inclui o campo `size` dos items. Um cliente pode finalizar uma compra sem especificar o tamanho mesmo quando o produto tem tamanhos disponíveis. Isso gera pedidos ambíguos para o lojista.

**Como corrigir:**
```php
'items.*.size' => 'nullable|string|max:50',
```

---

### IMPORTANTE 8 — EnsureAuthenticatedCustomer retorna 403 em vez de 401
**Arquivo:** `backend/app/Http/Middleware/EnsureAuthenticatedCustomer.php` (linha 15)  
**Risco:** Retornar HTTP 403 (Forbidden) quando o cliente não está autenticado é semanticamente incorreto. Deve ser 401 (Unauthorized) para indicar "precisa autenticar". O frontend pode tomar decisões erradas de redirecionamento baseadas no código HTTP.

```php
// Correção:
return response()->json(['message' => 'Acesso restrito a clientes.', 'status' => 401], 401);
```

---

### IMPORTANTE 9 — Dois arquivos .env paralelos para o mesmo container em produção
**Arquivo:** `docker-compose.prod.yml` (linhas 8 e 12)  
**Risco:** O container Laravel recebe configurações de duas fontes: `env_file: .env.production` (variáveis de processo) e `volumes: ./backend/.env:/var/www/.env` (arquivo lido pelo Dotenv). O comportamento de precedência é opaco e pode causar configurações híbridas inesperadas.

**Como corrigir:** Usar apenas uma fonte. A forma mais limpa é:
```yaml
# Remover o volume mount do .env e usar apenas:
env_file:
  - .env.production
```
E garantir que o .env.production contenha todas as variáveis necessárias.

---

## 4. RISCOS DE PRODUÇÃO

---

### RISCO 1 — Session driver database vs Redis
O `SESSION_DRIVER=database` funciona com PostgreSQL mas Redis já está disponível e configurado. Para produção com filas Redis, centralizar sessões também no Redis elimina um ponto de latência. Com múltiplos workers Laravel, o banco de dados é o gargalo.

---

### RISCO 2 — PAYMENT_PROVIDER ausente no .env.production
**Arquivo:** `.env.production`  
O `.env.production` não define `PAYMENT_PROVIDER`. O padrão em `config/services.php` é `mercadopago`. Isso pode funcionar, mas é melhor tornar explícito:
```env
PAYMENT_PROVIDER=mercadopago
```

---

### RISCO 3 — Queue worker sem supervisão de dead-letter
**Arquivo:** `docker-compose.prod.yml` (linha 31)  
O queue worker usa `--tries=3`. Após 3 falhas, o job vai para `failed_jobs`. Não há configuração de alertas ou monitoramento de jobs falhados. Jobs como `ProcessMercadoPagoWebhookJob` e `SendVerificationEmailJob` podem falhar silenciosamente.

**Recomendação:** Configurar monitoramento de `failed_jobs` (Laravel Horizon já está como dependência — verificar se está ativo) e alertas por email/Slack.

---

### RISCO 4 — Logs de debug podem expor dados sensíveis
**Arquivo:** `CheckoutController.php` (linha 396)  
```php
'response_body' => $errorDetails,  // pode conter dados da API do Mercado Pago
```
**Arquivo:** `WebhookController.php` (linha 22)  
```php
'signature' => $signature,  // expõe o formato da assinatura nos logs
```

Com `LOG_LEVEL=debug` em produção (`.env.production` linha 18), todos esses dados serão logados. Mudar para `LOG_LEVEL=error` e remover campos sensíveis dos logs.

---

### RISCO 5 — Stack trace exposto em modo debug no checkout
**Arquivo:** `backend/app/Http/Controllers/CheckoutController.php` (linhas 416 e 461)  
```php
'debug' => config('app.debug') ? $errorDetails : null,
```
Correto — usa `config('app.debug')`. Mas só funciona se `APP_DEBUG=false` em produção (ver Crítico 1).

---

### RISCO 5 — Backup e rollback de migrations não testado
Há 20+ migrations. Verificar se existe script de rollback e se o banco de staging foi testado com migração completa antes do deploy em produção.

---

## 5. MELHORIAS RECOMENDADAS (nice to have)

---

### MELHORIA 1 — Adicionar Permissões Granulares (RBAC) nos endpoints de review
**Arquivo:** `ReviewController.store()`  
A verificação `$customer = $request->user()` usa `auth('customer')` indiretamente via middleware `customer`. Está correto. Mas não verifica se o cliente já comprou o produto antes de permitir o review — qualquer cliente logado pode avaliar qualquer produto de qualquer loja Plus.

---

### MELHORIA 2 — Idempotency Key do Checkout pode colidir
**Arquivo:** `CheckoutController.php` (linha 368)  
```php
'X-Idempotency-Key' => $order->id,
```
Usar o UUID do pedido como idempotency key é correto, mas o mesmo pedido pode ser reenviado acidentalmente. Considerar um formato mais específico como `order-{id}-v1`.

---

### MELHORIA 3 — Rate limiting por IP e não por sessão no webhook
**Arquivo:** `routes/api.php` (linha 140-141)  
O webhook do Mercado Pago não tem rate limiting. Embora a verificação de assinatura proteja, adicionar `throttle:100,1` previne sobrecarga em caso de falha na verificação.

---

### MELHORIA 4 — Adicionar Content-Security-Policy ao frontend
**Arquivo:** `docker/nginx/prod.conf` (servidor feirafy.com.br)  
O nginx do frontend não define CSP. Next.js serve JavaScript de vários domínios e o R2 CDN. Adicionar CSP ao nginx do frontend previne XSS.

---

### MELHORIA 5 — Renovação automática do certificado SSL não monitorada
**Arquivo:** `docker-compose.prod.yml`  
O Certbot está configurado para renovar automaticamente, mas não há alertas quando a renovação falha. Considerar monitoramento externo (UptimeRobot, Cronitor) para certificado SSL.

---

### MELHORIA 6 — Adicionar `Referrer-Policy` e `Permissions-Policy` ao nginx do frontend
**Arquivo:** `docker/nginx/prod.conf`  
O nginx do frontend não tem headers de segurança equivalentes aos do backend. Adicionar:
```nginx
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Permissions-Policy "camera=(), microphone=(), geolocation=()" always;
```

---

### MELHORIA 7 — Duplicação de clientes HTTP no frontend
**Arquivo:** `frontend/services/customerAuth.ts` (linha 1)  
Importa `api` de `./api` enquanto outros serviços importam `apiClient` de `./apiClient`. Ambos exportam a mesma instância, mas cria confusão. Padronizar para importar sempre de `./apiClient`.

---

### MELHORIA 8 — Verificação de email do customer não implementada
**Arquivo:** `CustomerAuthController.registro()`  
O customer é criado sem `email_verified_at` e sem envio de email de verificação. Um usuário pode usar qualquer email (mesmo de outra pessoa) para criar conta e fazer compras.

---

## 6. CHECKLIST FINAL DE PRONTIDÃO PARA PRODUÇÃO

```
CRÍTICOS (todos devem ser ✅ antes do deploy):

[ ] APP_DEBUG=false em .env.production
[ ] LOG_LEVEL=error (ou warning) em .env.production
[ ] WebhookController.subscription() — adicionar verificarAssinatura()
[ ] config/services.php — adicionar 'webhook_secret' no bloco mercadopago
[ ] CheckoutController — corrigir notification_url para backend (api.feirafy.com.br)
[ ] Nginx prod.conf — remover headers CORS duplicados (deixar apenas para Laravel)
[ ] backend/.env — remover credenciais de produção, usar apenas para dev
[ ] .env.production — substituir TODOS os placeholders por valores reais de produção
[ ] TRUSTED_PROXIES — definir IP real do proxy, não '*'
[ ] MP_ACCESS_TOKEN — token de produção (começa com APP_USR-)
[ ] MP_PUBLIC_KEY — public key de produção
[ ] MP_WEBHOOK_SECRET — segredo real do webhook Mercado Pago

IMPORTANTES (corrigir em breve):

[ ] ProdutoController.show() — adicionar filtro por tenant_id
[ ] Verificar histórico git das chaves SSL: git log --all -- docker/nginx/ssl/privkey.pem
[ ] Customer.sendPasswordResetNotification() — criar notificação customizada
[ ] Trocar conta Gmail por serviço transacional (Resend, SendGrid, Postmark)
[ ] EnsureAuthenticatedCustomer — retornar 401 em vez de 403
[ ] SESSION_DRIVER=redis em produção (recomendado)
[ ] PAYMENT_PROVIDER=mercadopago declarado explicitamente no .env.production
[ ] Configurar monitoramento de failed_jobs (Horizon ou alertas externos)

VERIFICAÇÕES OPERACIONAIS:

[ ] Testar migration completa em banco de staging antes de produção
[ ] Testar fluxo completo de pagamento com token de produção do Mercado Pago
[ ] Verificar que certbot renova automaticamente (testar dry-run)
[ ] Verificar que queue worker está processando (laravel-queue healthcheck)
[ ] Verificar que Redis está acessível com senha (REDIS_PASSWORD configurado)
[ ] Testar webhook do Mercado Pago com ferramenta de simulação do painel MP
[ ] Verificar deliverability de email (SPF/DKIM alinhados com MAIL_FROM_ADDRESS)
[ ] Revisar logs após primeiro deploy para verificar ausência de erros críticos
```

---

## APÊNDICE — Resumo de Arquivos por Criticidade

| Arquivo | Criticidade | Problema |
|---------|------------|----------|
| `.env.production` | CRÍTICO | APP_DEBUG=true, LOG_LEVEL=debug, placeholders, credenciais Gmail |
| `WebhookController.php` | CRÍTICO | subscription() sem verificação de assinatura |
| `config/services.php` | CRÍTICO | webhook_secret não mapeado — quebra todos os webhooks |
| `CheckoutController.php` | CRÍTICO | notification_url aponta para frontend |
| `docker/nginx/prod.conf` | CRÍTICO | CORS duplicado anula restrições do Laravel |
| `backend/.env` | CRÍTICO | Credenciais de produção + montado em produção |
| `ProdutoController.php` | IMPORTANTE | show() sem filtro de tenant |
| `docker/nginx/ssl/privkey.pem` | IMPORTANTE | Chave privada SSL no projeto |
| `Customer.php` | IMPORTANTE | sendPasswordResetNotification() bugado |
| `routes/api.php` | IMPORTANTE | Throttle permissivo no login de customer |
| `docker-compose.prod.yml` | IMPORTANTE | Duas fontes de config para mesmo container |
