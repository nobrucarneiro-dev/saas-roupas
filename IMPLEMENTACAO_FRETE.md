# 📦 Implementação do Sistema de Cálculo de Frete

## ✅ Concluído: FRETE01 — Integração com Melhor Envio

### 🎯 O que foi implementado:

#### Backend (Laravel):
1. ✅ **Migrations criadas:**
   - `2026_04_20_100000_add_shipping_to_orders_table.php` - Adiciona campos de frete na tabela `orders`
   - `2026_04_20_100001_add_shipping_config_to_tenants_table.php` - Adiciona configurações de frete na tabela `tenants`

2. ✅ **Service criado:**
   - `app/Services/MelhorEnvioService.php` - Integração completa com API Melhor Envio
   - Suporte a sandbox e produção
   - Fallback com valores mockados quando API não está configurada

3. ✅ **Controller criado:**
   - `app/Http/Controllers/ShippingController.php` - Endpoint público para cálculo de frete
   - Rota: `POST /api/{slug}/calcular-frete`

4. ✅ **CheckoutController atualizado:**
   - Agora aceita dados de frete e endereço de entrega
   - Calcula total incluindo custo de frete

5. ✅ **Models atualizados:**
   - `Order` - Campos de frete e endereço adicionados ao `$fillable`
   - `Tenant` - Campos de configuração de frete adicionados

6. ✅ **Configurações:**
   - `config/services.php` - Configuração do Melhor Envio
   - `.env.example` - Variáveis de ambiente documentadas

#### Frontend (Next.js):
1. ✅ **Service criado:**
   - `services/shipping.ts` - Funções para calcular frete

2. ✅ **Componente criado:**
   - `components/loja/ShippingCalculator.tsx` - Interface visual para seleção de frete
   - Exibe opções de PAC, SEDEX, etc. com preços e prazos

3. ✅ **Checkout atualizado:**
   - `app/[slug]/checkout/page.tsx` - Integrado com cálculo de frete
   - Cliente deve selecionar opção de frete antes de finalizar
   - Total atualizado incluindo valor do frete

4. ✅ **Types atualizados:**
   - `types/index.ts` - Interfaces para `ShippingOption`, `ShippingData`, etc.

---

## 🚀 Como usar:

### 1. Rodar as migrations:

```bash
# Se estiver usando Docker:
docker compose -f docker-compose.dev.yml exec laravel.test php artisan migrate

# Ou diretamente:
cd backend
php artisan migrate
```

### 2. Configurar variáveis de ambiente:

No arquivo `.env` do backend, adicione:

```bash
# Melhor Envio - API de cálculo de frete
# Deixe vazio para usar valores mockados (desenvolvimento)
MELHOR_ENVIO_TOKEN=
MELHOR_ENVIO_SANDBOX=true
```

### 3. Configurar CEP de origem da loja:

O lojista precisa configurar o CEP de origem no painel (futuramente será adicionado na interface):

```sql
-- Por enquanto, configurar manualmente no banco:
UPDATE tenants 
SET shipping_origin_cep = '01310-100'  -- CEP da loja
WHERE slug = 'sua-loja';
```

### 4. Testar o fluxo:

1. Acesse `/{slug}/checkout` como cliente autenticado
2. Preencha o CEP de destino
3. Clique em "Calcular frete"
4. Selecione uma opção (PAC, SEDEX, etc.)
5. Finalize a compra

---

## 🔑 Melhor Envio - Como obter token:

### Desenvolvimento (Sandbox):
1. Acesse: https://sandbox.melhorenvio.com.br/
2. Crie uma conta
3. Vá em "Configurações" → "Tokens"
4. Gere um novo token
5. Cole no `.env`: `MELHOR_ENVIO_TOKEN=seu_token_aqui`
6. Mantenha: `MELHOR_ENVIO_SANDBOX=true`

### Produção:
1. Acesse: https://melhorenvio.com.br/painel/gerenciar/tokens
2. Gere um token de produção
3. Cole no `.env`: `MELHOR_ENVIO_TOKEN=seu_token_produção`
4. Altere para: `MELHOR_ENVIO_SANDBOX=false`

---

## 📋 Funcionalidades implementadas:

### ✅ Cálculo de frete automático
- Integração com API Melhor Envio
- Suporte a múltiplas transportadoras (Correios, Jadlog, etc.)
- Exibe PAC, SEDEX e outras opções disponíveis

### ✅ Interface intuitiva
- Cliente calcula frete no checkout
- Exibe preço e prazo de entrega
- Seleção visual de opções

### ✅ Dados salvos no pedido
- Método de envio (PAC, SEDEX, etc.)
- Custo do frete
- Prazo de entrega
- Endereço completo de entrega

### ✅ Valores mockados para desenvolvimento
- Se `MELHOR_ENVIO_TOKEN` estiver vazio, usa valores fictícios
- PAC: R$ 15,90 - 7 dias
- SEDEX: R$ 28,50 - 3 dias

---

## 🎨 Melhorias futuras sugeridas:

1. **Painel do lojista:**
   - Interface para configurar CEP de origem
   - Configurar dimensões e peso padrão dos produtos
   - Visualizar histórico de fretes

2. **Otimizações:**
   - Cache de resultados de frete (mesmo CEP + produtos)
   - Cálculo de frete por produto (peso e dimensões individuais)

3. **Features adicionais:**
   - Frete grátis acima de X reais
   - Integração com outras APIs (Kangu, Frete Rápido)
   - Rastreamento de pedidos via Melhor Envio

---

## 📊 Estrutura dos dados:

### Campos adicionados em `orders`:
- `shipping_method` - Nome do método (PAC, SEDEX)
- `shipping_service` - Serviço específico
- `shipping_cost` - Custo do frete
- `shipping_delivery_days` - Prazo de entrega
- `shipping_company` - Transportadora (Correios, etc.)
- `shipping_cep` - CEP de entrega
- `shipping_rua`, `shipping_numero`, `shipping_complemento`
- `shipping_bairro`, `shipping_cidade`, `shipping_estado`

### Campos adicionados em `tenants`:
- `shipping_origin_cep` - CEP de origem da loja
- `shipping_default_weight` - Peso padrão (0.3 kg)
- `shipping_default_height` - Altura padrão (2 cm)
- `shipping_default_width` - Largura padrão (11 cm)
- `shipping_default_length` - Comprimento padrão (16 cm)

---

## 🐛 Troubleshooting:

### Erro "CEP de origem não configurado"
**Solução:** Configure o `shipping_origin_cep` no tenant:
```sql
UPDATE tenants SET shipping_origin_cep = '01310-100' WHERE slug = 'sua-loja';
```

### Erro "Token do Melhor Envio não configurado"
**Comportamento esperado:** Sistema usa valores mockados automaticamente.
**Solução:** Para usar API real, configure `MELHOR_ENVIO_TOKEN` no `.env`

### Nenhuma opção de frete disponível
**Causas possíveis:**
- CEP de origem ou destino inválido
- Produto muito pesado ou grande
- API do Melhor Envio indisponível (fallback para mock)

---

**Data de implementação:** 20 de abril de 2026  
**Tarefa:** FRETE01 — Integração com Melhor Envio para cálculo de frete
