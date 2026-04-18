#!/bin/bash

# ============================================================================
# VERIFICAÇÃO — Tabela personal_access_tokens na VPS
# ============================================================================

set -e

echo "🔍 VERIFICANDO tabelas no banco de dados..."
echo ""

# Tentar diferentes usuários comuns
USUARIOS=("deploy" "postgres" "root" "saas_bras")

# Verificar qual usuário funciona
for USER in "${USUARIOS[@]}"; do
    echo "Tentando conectar como usuário: $USER"
    if docker compose -f docker-compose.prod.yml exec -T postgres psql -U "$USER" -d saas_bras_production -c "\dt" 2>/dev/null | grep -q "personal_access_tokens"; then
        echo "✅ Conexão bem-sucedida com usuário: $USER"
        echo ""
        echo "📋 Tabelas encontradas:"
        docker compose -f docker-compose.prod.yml exec -T postgres psql -U "$USER" -d saas_bras_production -c "\dt" | grep -E "(personal_access|customers|Name|---)"
        echo ""
        echo "✅ Tabela 'personal_access_tokens' EXISTE!"
        exit 0
    fi
done

echo "⚠️  Não foi possível verificar com usuários padrão."
echo ""
echo "📝 Tente manualmente:"
echo "   docker compose -f docker-compose.prod.yml exec postgres psql -U <usuario> -d saas_bras_production -c '\dt'"
echo ""
