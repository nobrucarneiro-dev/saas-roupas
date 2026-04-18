#!/bin/bash

# ============================================================================
# CORRIGIR TABELA personal_access_tokens PARA SUPORTAR UUID
# ============================================================================

set -e

echo "🔧 CORRIGINDO personal_access_tokens PARA UUID..."
echo ""

if [ ! -f "docker-compose.prod.yml" ]; then
    echo "❌ Erro: docker-compose.prod.yml não encontrado!"
    exit 1
fi

echo "Alterando tokenable_id de bigint para UUID..."

docker compose -f docker-compose.prod.yml exec -T postgres psql -U saas_user -d saas_bras_production << 'EOF'
-- Dropar tabela personal_access_tokens antiga
DROP TABLE IF EXISTS personal_access_tokens CASCADE;

-- Recriar com tokenable_id como UUID
CREATE TABLE personal_access_tokens (
    id BIGSERIAL PRIMARY KEY,
    tokenable_type VARCHAR(255) NOT NULL,
    tokenable_id UUID NOT NULL,  -- MUDANÇA: de BIGINT para UUID
    name VARCHAR(255) NOT NULL,
    token VARCHAR(64) NOT NULL UNIQUE,
    abilities TEXT,
    last_used_at TIMESTAMP,
    expires_at TIMESTAMP,
    created_at TIMESTAMP,
    updated_at TIMESTAMP
);

-- Criar índice
CREATE INDEX personal_access_tokens_tokenable_type_tokenable_id_index 
    ON personal_access_tokens (tokenable_type, tokenable_id);

-- Verificar estrutura
\d personal_access_tokens
EOF

echo ""
echo "✅ Tabela personal_access_tokens corrigida para UUID!"
echo ""
echo "Teste novamente o cadastro em:"
echo "   https://feirafy.com.br/oliveira/entrar"
echo ""
