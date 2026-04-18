#!/bin/bash

# ============================================================================
# SCRIPT DE CORREÇÃO — Tabela personal_access_tokens
# ============================================================================
# Este script corrige o erro: relation "personal_access_tokens" does not exist
# ============================================================================

set -e

echo "🚨 CORREÇÃO: Criando tabela personal_access_tokens"
echo ""

# Verificar se está no diretório correto
if [ ! -f "docker-compose.prod.yml" ]; then
    echo "❌ Erro: docker-compose.prod.yml não encontrado!"
    echo "Execute este script no diretório raiz do projeto."
    exit 1
fi

# 1. Publicar migration do Sanctum
echo "📦 Publicando migration do Sanctum..."
docker compose -f docker-compose.prod.yml exec laravel php artisan vendor:publish --provider="Laravel\Sanctum\SanctumServiceProvider" --tag="sanctum-migrations" --force

echo ""
echo "✅ Migration do Sanctum publicada!"
echo ""

# 2. Verificar se foi criada
echo "🔍 Verificando migrations criadas..."
docker compose -f docker-compose.prod.yml exec laravel ls -la database/migrations | grep -E "(sanctum|personal_access)" || echo "⚠️  Migration não encontrada localmente"

echo ""

# 3. Executar migrations
echo "⚡ Executando migrations..."
docker compose -f docker-compose.prod.yml exec laravel php artisan migrate --force

echo ""

# 4. Verificar se a tabela foi criada
echo "🔍 Verificando se tabela foi criada no banco..."
if docker compose -f docker-compose.prod.yml exec postgres psql -U postgres -d saas_bras_production -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_name = 'personal_access_tokens';" | grep -q "1"; then
    echo "✅ Tabela 'personal_access_tokens' criada com sucesso!"
else
    echo "❌ Tabela NÃO foi criada. Tentando criação manual..."
    echo ""
    docker compose -f docker-compose.prod.yml exec postgres psql -U postgres -d saas_bras_production <<EOF
CREATE TABLE IF NOT EXISTS personal_access_tokens (
    id BIGSERIAL PRIMARY KEY,
    tokenable_type VARCHAR(255) NOT NULL,
    tokenable_id UUID NOT NULL,
    name VARCHAR(255) NOT NULL,
    token VARCHAR(64) NOT NULL UNIQUE,
    abilities TEXT,
    last_used_at TIMESTAMP,
    expires_at TIMESTAMP,
    created_at TIMESTAMP,
    updated_at TIMESTAMP
);

CREATE INDEX IF NOT EXISTS personal_access_tokens_tokenable_type_tokenable_id_index 
    ON personal_access_tokens (tokenable_type, tokenable_id);
EOF
    echo "✅ Tabela criada manualmente!"
fi

echo ""

# 5. Listar todas as tabelas
echo "📋 Tabelas existentes no banco:"
docker compose -f docker-compose.prod.yml exec postgres psql -U postgres -d saas_bras_production -c "\dt" | grep -E "(personal_access|customers|Name)"

echo ""
echo "✅ Correção concluída!"
echo ""
echo "🧪 Teste agora:"
echo "   https://feirafy.com.br/oliveira/entrar"
echo ""
