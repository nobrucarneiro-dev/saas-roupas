#!/bin/bash

# ============================================================================
# ADICIONAR CAMPO CPF NA TABELA CUSTOMERS
# ============================================================================

set -e

echo "➕ ADICIONANDO CAMPO CPF..."
echo ""

if [ ! -f "docker-compose.prod.yml" ]; then
    echo "❌ Erro: docker-compose.prod.yml não encontrado!"
    exit 1
fi

echo "Adicionando coluna CPF na tabela customers..."

docker compose -f docker-compose.prod.yml exec -T postgres psql -U saas_user -d saas_bras_production << 'EOF'
-- Adicionar coluna CPF
ALTER TABLE customers ADD COLUMN IF NOT EXISTS cpf VARCHAR(14) NULL;

-- Verificar estrutura da tabela
\d customers
EOF

echo ""
echo "✅ Campo CPF adicionado!"
echo ""
echo "Teste novamente o cadastro em:"
echo "   https://feirafy.com.br/oliveira/entrar"
echo ""
