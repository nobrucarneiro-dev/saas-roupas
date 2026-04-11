#!/bin/bash

# Script de teste para a integração do Mercado Pago
# Uso: ./TESTE_CHECKOUT.sh

set -e

BASE_URL="http://localhost:8000/api"
echo "=== TESTE DE INTEGRAÇÃO MERCADO PAGO ==="
echo ""

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 1. Login
echo -e "${YELLOW}[1/4] Fazendo login...${NC}"
read -p "Email: " EMAIL
read -sp "Senha: " PASSWORD
echo ""

LOGIN_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}")

TOKEN=$(echo $LOGIN_RESPONSE | jq -r '.data.token // empty')

if [ -z "$TOKEN" ]; then
    echo -e "${RED}❌ Erro ao fazer login${NC}"
    echo $LOGIN_RESPONSE | jq '.'
    exit 1
fi

echo -e "${GREEN}✓ Login realizado com sucesso${NC}"
echo ""

# 2. Verificar assinatura
echo -e "${YELLOW}[2/4] Verificando assinatura...${NC}"
SUBSCRIPTION_RESPONSE=$(curl -s -X GET "$BASE_URL/painel/assinatura" \
  -H "Authorization: Bearer $TOKEN")

PLAN=$(echo $SUBSCRIPTION_RESPONSE | jq -r '.data.plan // empty')

if [ "$PLAN" != "plus" ]; then
    echo -e "${RED}❌ Plano atual: $PLAN (necessário: plus)${NC}"
    exit 1
fi

echo -e "${GREEN}✓ Plano verificado: $PLAN${NC}"
echo ""

# 3. Listar pedidos
echo -e "${YELLOW}[3/4] Listando pedidos...${NC}"
ORDERS_RESPONSE=$(curl -s -X GET "$BASE_URL/painel/pedidos" \
  -H "Authorization: Bearer $TOKEN")

echo $ORDERS_RESPONSE | jq '.data[] | {id, customer_name, total, status}'
echo ""

read -p "Digite o ID do pedido para criar checkout: " ORDER_ID
echo ""

# 4. Criar checkout
echo -e "${YELLOW}[4/4] Criando checkout...${NC}"
CHECKOUT_RESPONSE=$(curl -s -X POST "$BASE_URL/painel/pedidos/$ORDER_ID/checkout" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json")

STATUS=$(echo $CHECKOUT_RESPONSE | jq -r '.status // empty')

if [ "$STATUS" = "200" ]; then
    echo -e "${GREEN}✓ Checkout criado com sucesso!${NC}"
    echo ""
    echo "Dados do checkout:"
    echo $CHECKOUT_RESPONSE | jq '.data'
    echo ""
    CHECKOUT_URL=$(echo $CHECKOUT_RESPONSE | jq -r '.data.checkout_url')
    echo -e "${GREEN}URL de pagamento:${NC}"
    echo "$CHECKOUT_URL"
    echo ""
    echo "Copie e cole esta URL no navegador para testar o checkout."
else
    echo -e "${RED}❌ Erro ao criar checkout${NC}"
    echo $CHECKOUT_RESPONSE | jq '.'
    exit 1
fi

echo ""
echo -e "${GREEN}=== TESTE CONCLUÍDO COM SUCESSO ===${NC}"
