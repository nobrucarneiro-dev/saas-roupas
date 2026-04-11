# Integração Mercado Pago - Tarefa T4.1

## Resumo da Implementação

Esta documentação descreve a integração completa do Mercado Pago no SaaS de Roupas, permitindo que tenants com plano **Plus** criem checkouts de pagamento para pedidos.

---

## 1. Dependências Adicionadas

### composer.json
Adicionada a dependência oficial do SDK do Mercado Pago:
```json
"mercadopago/dx-php": "^3.0"
```

**Instalação:**
```bash
cd backend
composer install
```

---

## 2. Configuração

### config/services.php
Adicionada configuração do Mercado Pago:
```php
'mercadopago' => [
    'access_token' => env('MP_ACCESS_TOKEN'),
    'public_key' => env('MP_PUBLIC_KEY'),
],
```

### config/app.php
Adicionada configuração da URL do frontend:
```php
'frontend_url' => env('FRONTEND_URL', 'http://localhost:3000'),
```

### Variáveis de Ambiente (.env)
As seguintes variáveis já estão no `.env.example` e devem ser configuradas:
```env
MP_ACCESS_TOKEN=seu_token_de_acesso
MP_PUBLIC_KEY=sua_chave_publica
FRONTEND_URL=http://localhost:3001
```

**Obtenção das credenciais:**
1. Acesse: https://www.mercadopago.com.br/developers
2. Vá em "Suas integrações" > "Suas credenciais"
3. Copie o Access Token e Public Key (use as de teste primeiro)

---

## 3. Service Layer

### app/Services/MercadoPagoService.php

Service responsável pela comunicação com a API do Mercado Pago.

**Método principal:**
```php
public function criarPreferencia(Order $order): array
```

**Funcionalidades:**
- Configura o SDK com o access token
- Cria preferência de pagamento com os itens do pedido
- Configura URLs de retorno (sucesso, falha, pendente)
- Configura URL de notificação para webhooks
- Define a referência externa como o ID do pedido

**Retorno:**
```php
[
    'preference_id' => 'string',  // ID da preferência criada
    'checkout_url'  => 'string',  // URL para redirecionar o cliente
]
```

---

## 4. Controller

### app/Http/Controllers/Painel/PainelCheckoutController.php

Controller que gerencia a criação de checkouts.

**Rota:** `POST /api/painel/pedidos/{id}/checkout`

**Middleware:**
- `auth:sanctum` - Requer autenticação
- `role:tenant_owner,tenant_member` - Requer papel de tenant

**Validações:**
1. Verifica se o usuário tem um tenant associado
2. Verifica se o tenant possui assinatura ativa
3. Verifica se o plano da assinatura é **Plus**
4. Verifica se o pedido existe e pertence ao tenant

**Resposta de Sucesso (200):**
```json
{
  "data": {
    "preference_id": "123456789-abc-def",
    "checkout_url": "https://www.mercadopago.com.br/checkout/v1/redirect?pref_id=..."
  },
  "message": "Checkout criado com sucesso.",
  "status": 200
}
```

**Possíveis Erros:**
- **403:** Plano não é Plus
- **404:** Tenant ou pedido não encontrado
- **500:** Erro ao comunicar com Mercado Pago

---

## 5. Rotas

### routes/api.php

Adicionada rota no grupo do painel:
```php
Route::post('/pedidos/{id}/checkout', [PainelCheckoutController::class, 'store'])
    ->name('pedidos.checkout');
```

**Rota completa:** `POST /api/painel/pedidos/{id}/checkout`

---

## 6. Fluxo de Uso

### 6.1. Frontend - Criar Checkout
```javascript
// Exemplo de chamada no frontend
const response = await fetch(`/api/painel/pedidos/${pedidoId}/checkout`, {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
  }
});

const data = await response.json();
// Redirecionar o usuário para o checkout
window.location.href = data.data.checkout_url;
```

### 6.2. URLs de Retorno

Após o pagamento, o Mercado Pago redireciona o cliente para:

- **Sucesso:** `{FRONTEND_URL}/pedido/{id}/sucesso`
- **Falha:** `{FRONTEND_URL}/pedido/{id}/erro`
- **Pendente:** `{FRONTEND_URL}/pedido/{id}/pendente`

Essas rotas devem ser implementadas no frontend.

### 6.3. Webhook (Futuro - T4.2)

O Mercado Pago enviará notificações para:
```
POST {APP_URL}/api/webhook/mercadopago
```

Esta rota será implementada na próxima tarefa (T4.2).

---

## 7. Estrutura de Dados

### Order Model
```php
- id (UUID)
- tenant_id (UUID)
- customer_name (string)
- customer_phone (string)
- status (string)
- total (decimal)
- created_at (datetime)
```

### OrderItem Model
```php
- id (UUID)
- order_id (UUID)
- product_id (UUID)
- product_name (string)
- price (decimal)
- quantity (integer)
```

---

## 8. Segurança

### Restrições Implementadas:
1. **Autenticação obrigatória** via Sanctum
2. **Autorização por papel** (tenant_owner ou tenant_member)
3. **Verificação de plano** (somente Plus)
4. **Isolamento de dados** (pedido deve pertencer ao tenant do usuário)
5. **Logs de erro** para debugging sem expor dados sensíveis

---

## 9. Tratamento de Erros

O controller possui tratamento robusto de erros:

```php
try {
    // Lógica principal
} catch (ModelNotFoundException $e) {
    // Pedido não encontrado - 404
} catch (MPApiException $e) {
    // Erro da API do Mercado Pago - 500
    // Logs detalhados incluindo resposta da API
} catch (Exception $e) {
    // Erro genérico - 500
}
```

Todos os erros são logados para facilitar debugging.

---

## 10. Testes

### Teste Manual com cURL:

```bash
# 1. Fazer login e obter token
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"owner@tenant.com","password":"password"}'

# 2. Criar checkout
curl -X POST http://localhost:8000/api/painel/pedidos/{ID_DO_PEDIDO}/checkout \
  -H "Authorization: Bearer SEU_TOKEN" \
  -H "Content-Type: application/json"
```

### Checklist de Testes:
- [ ] Criar checkout com plano Basic (deve retornar 403)
- [ ] Criar checkout com plano Plus (deve retornar 200 com URLs)
- [ ] Criar checkout com pedido inexistente (deve retornar 404)
- [ ] Criar checkout com pedido de outro tenant (deve retornar 404)
- [ ] Verificar se a URL do checkout funciona no Mercado Pago

---

## 11. Próximos Passos

### Tarefa T4.2 - Webhook do Mercado Pago:
1. Criar rota `POST /api/webhook/mercadopago`
2. Validar assinatura do webhook
3. Processar notificações de pagamento
4. Atualizar status do pedido automaticamente

### Frontend:
1. Implementar botão "Gerar Link de Pagamento"
2. Criar páginas de retorno (sucesso/erro/pendente)
3. Mostrar status do pagamento em tempo real

---

## 12. Referências

- [Documentação oficial Mercado Pago PHP SDK](https://www.mercadopago.com.br/developers/pt/docs/sdks-library/server-side/php)
- [Checkout Pro - Preferências](https://www.mercadopago.com.br/developers/pt/docs/checkout-pro/checkout-customization/preferences)
- [Webhook Notifications](https://www.mercadopago.com.br/developers/pt/docs/your-integrations/notifications/webhooks)

---

## 13. Arquivos Criados/Modificados

### Criados:
- `backend/app/Services/MercadoPagoService.php`
- `backend/app/Http/Controllers/Painel/PainelCheckoutController.php`
- `INTEGRACAO_MERCADOPAGO.md` (esta documentação)

### Modificados:
- `backend/composer.json`
- `backend/config/services.php`
- `backend/config/app.php`
- `backend/routes/api.php`

---

**Status:** ✅ Implementação completa da Tarefa T4.1
**Próxima tarefa:** T4.2 - Implementação do Webhook
