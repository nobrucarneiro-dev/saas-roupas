# CORREÇÕES APLICADAS — Sessão 4

## ✅ FRONTEND — CONCLUÍDO

### BUG 1: Preço "R$ NaN" — CORRIGIDO ✓

**Arquivo modificado:** `frontend/hooks/useCarrinho.ts`

**Correções aplicadas:**
- Adicionada função `parsePrice()` para garantir conversão segura de string → number
- Aplicado `parsePrice()` em:
  - `adicionarItem()` — garante que preço seja número ao adicionar no carrinho
  - `totalValor` — garante cálculo correto do total sem NaN
- Tratamento de valores inválidos (retorna 0 se NaN)

### BUG 2: Carrinho mostrando WhatsApp para PLUS — CORRIGIDO ✓

**Arquivos modificados:**
- `frontend/components/loja/CartDrawer.tsx`
- `frontend/components/loja/CartFloat.tsx`
- `frontend/app/[slug]/layout.tsx`

**Mudanças:**
- `CartDrawer` agora recebe `tenant` completo (não só `whatsapp`)
- Verifica plano: `tenant?.subscription?.plan === 'plus'`
- Lógica condicional:
  - **PLANO BASIC** → Botão "Enviar pedido via WhatsApp"
  - **PLANO PLUS** → Botão "Finalizar compra" (redireciona para checkout)
- Criado componente `BotaoCheckoutPlus` dentro do `CartDrawer`
- Botão verifica se customer está logado e redireciona adequadamente

### NOVOS RECURSOS IMPLEMENTADOS ✓

#### 1. Serviços de API

**`frontend/services/customerAuth.ts`**
- `customerLogin()` — POST /api/{slug}/auth/login
- `customerRegistro()` — POST /api/{slug}/auth/registro
- `customerLogout()` — POST /api/{slug}/auth/logout
- `getCustomerMe()` — GET /api/{slug}/auth/me

**`frontend/services/checkout.ts`**
- `criarPreferenciaMercadoPago()` — POST /api/{slug}/checkout/criar-preferencia
- `buscarCep()` — GET /api/{slug}/cep/{cep}
- `listarEnderecos()` — GET /api/{slug}/minha-conta/enderecos
- `salvarEndereco()` — POST /api/{slug}/minha-conta/enderecos

#### 2. Hook de autenticação do cliente

**`frontend/hooks/useCustomerAuth.ts`**
- Gerencia estado de autenticação do cliente final (diferente do lojista)
- Expõe: `customer`, `isLoggedIn`, `loading`, `login()`, `registro()`, `logout()`
- Verifica auth automaticamente ao montar
- Usado nas páginas de checkout e login

#### 3. Páginas criadas

**`frontend/app/[slug]/entrar/page.tsx`**
- Login + cadastro do cliente final em abas
- Validação de formulários
- Redireciona para `?redirect=` após login (ex: checkout)
- Mensagens de erro amigáveis

**`frontend/app/[slug]/checkout/page.tsx`**
- Verifica se plano é PLUS (redireciona se BASIC)
- Verifica se customer está logado (redireciona para /entrar)
- Verifica se carrinho tem itens
- Mostra resumo dos itens do carrinho
- Formulário de endereço com busca de CEP
- Botão "Pagar com Mercado Pago"
- Limpa carrinho e redireciona para MP ao finalizar

**Páginas de retorno do Mercado Pago:**
- `frontend/app/[slug]/checkout/sucesso/page.tsx`
- `frontend/app/[slug]/checkout/erro/page.tsx`
- `frontend/app/[slug]/checkout/pendente/page.tsx`

---

## ⚠️ BACKEND — PENDENTE

### Endpoints que PRECISAM ser criados:

#### 1. Autenticação do cliente final

```php
// POST /api/{slug}/auth/login
// body: { email, password }
// response: { data: Customer, message, status }

// POST /api/{slug}/auth/registro
// body: { name, email, phone, password, password_confirmation }
// response: { data: Customer, message, status }

// POST /api/{slug}/auth/logout
// response: { message, status }

// GET /api/{slug}/auth/me
// response: { data: Customer | null, message, status }
```

**IMPORTANTE:**
- Guard de auth do customer é SEPARADO do guard do lojista
- Sugestão: `auth:customer` guard no Sanctum
- Criar tabela `customers` se ainda não existe
- Criar model `Customer` com trait `BelongsToTenant`

#### 2. Checkout Mercado Pago

```php
// POST /api/{slug}/checkout/criar-preferencia
// middleware: auth:customer
// body: {
//   items: [{ product_id, product_name, price, quantity }],
//   customer_name, customer_phone, customer_email
// }
// response: {
//   init_point: string,
//   sandbox_init_point: string,
//   preference_id: string
// }
```

**Dependências:**
- `composer require mercadopago/dx-php`
- Variáveis de ambiente:
  ```
  MERCADOPAGO_ACCESS_TOKEN=APP_USR-...
  MERCADOPAGO_PUBLIC_KEY=APP_USR-...
  ```

#### 3. Busca de CEP

```php
// GET /api/{slug}/cep/{cep}
// response: {
//   cep, rua, bairro, cidade, estado
// }
```

**Implementação sugerida:**
- Usar API ViaCEP: `https://viacep.com.br/ws/{cep}/json/`
- Cache de 24h para CEPs consultados

#### 4. Endereços do cliente

```php
// GET /api/{slug}/minha-conta/enderecos
// middleware: auth:customer
// response: { data: Endereco[], message, status }

// POST /api/{slug}/minha-conta/enderecos
// middleware: auth:customer
// body: { cep, rua, numero, complemento, bairro, cidade, estado }
// response: { data: Endereco, message, status }
```

**Criar tabela:** `customer_addresses`

---

## 🗂️ ESTRUTURA DE ARQUIVOS CRIADOS/MODIFICADOS

### Frontend

```
frontend/
├── hooks/
│   ├── useCarrinho.ts              ✏️ MODIFICADO (bug NaN corrigido)
│   └── useCustomerAuth.ts          ✨ NOVO
├── services/
│   ├── customerAuth.ts             ✨ NOVO
│   └── checkout.ts                 ✨ NOVO
├── components/loja/
│   ├── CartDrawer.tsx              ✏️ MODIFICADO (lógica PLUS/BASIC)
│   └── CartFloat.tsx               ✏️ MODIFICADO (passa tenant completo)
├── app/[slug]/
│   ├── layout.tsx                  ✏️ MODIFICADO (passa tenant completo)
│   ├── entrar/
│   │   └── page.tsx                ✨ NOVO
│   └── checkout/
│       ├── page.tsx                ✨ NOVO
│       ├── sucesso/page.tsx        ✨ NOVO
│       ├── erro/page.tsx           ✨ NOVO
│       └── pendente/page.tsx       ✨ NOVO
```

---

## 📋 VALIDAÇÃO NECESSÁRIA

### 1. Testar correção do bug NaN
```bash
# Acessar: https://feirafy.com.br/oliveira/produtos/calca-jeans-masculina
# Verificar se preço exibe "R$ 89,90" (não "R$ NaN")
# Adicionar ao carrinho e verificar total correto
```

### 2. Testar lógica do carrinho PLUS vs BASIC
```bash
# Tenant PLUS (oliveira):
# - Carrinho deve mostrar "Finalizar compra"
# - Não deve mostrar botão WhatsApp

# Tenant BASIC (outro):
# - Carrinho deve mostrar "Enviar pedido via WhatsApp"
# - Não deve mostrar botão de checkout
```

### 3. Testar fluxo de checkout (após backend pronto)
```bash
# 1. Acessar loja PLUS → adicionar produtos ao carrinho
# 2. Clicar em "Finalizar compra"
# 3. Deve redirecionar para /oliveira/entrar?redirect=checkout
# 4. Fazer login/cadastro
# 5. Preencher endereço
# 6. Clicar em "Pagar com Mercado Pago"
# 7. Deve redirecionar para MP
# 8. Após pagamento, deve retornar para /oliveira/checkout/sucesso
```

---

## 🚀 PRÓXIMOS PASSOS

1. ✅ Frontend: Todas as correções aplicadas
2. ⏳ Backend: Criar endpoints listados acima
3. ⏳ Backend: Criar migration `customers`
4. ⏳ Backend: Criar migration `customer_addresses`
5. ⏳ Backend: Instalar SDK Mercado Pago
6. ⏳ Backend: Configurar guard `auth:customer`
7. ⏳ Backend: Criar controllers:
   - `CustomerAuthController`
   - `CheckoutController`
   - `CustomerAddressController`
8. ⏳ Deploy: Rebuild do frontend na VPS
9. ⏳ Testes: Validar bugs corrigidos
10. ⏳ Testes: Validar checkout PLUS completo

---

## 📝 OBSERVAÇÕES IMPORTANTES

1. **Conversão de preço:**
   - Sempre usar `parseFloat(String(value))` ao manipular preços
   - Tratar caso de NaN retornando 0

2. **Guard separado para customer:**
   - NÃO usar `auth:sanctum` (esse é para lojistas)
   - Criar `auth:customer` específico
   - Sessões/cookies separados por contexto

3. **Verificação de plano:**
   - Sempre usar `tenant?.subscription?.plan === 'plus'`
   - Nunca hardcoded por slug
   - Verificar no backend também (nunca confiar só no frontend)

4. **Mercado Pago:**
   - Init point redireciona para checkout do MP
   - Após pagamento, MP redireciona para URLs configuradas na preferência
   - Implementar webhook para atualizar status do pedido automaticamente

---

## ✨ RESUMO DAS MELHORIAS

- ✅ Bug do preço "R$ NaN" corrigido
- ✅ Carrinho agora diferencia planos BASIC e PLUS corretamente
- ✅ Fluxo de checkout completo para plano PLUS
- ✅ Login/cadastro separado para cliente final
- ✅ Páginas de retorno do Mercado Pago
- ✅ Código preparado para integração com backend
