#!/bin/bash

# ============================================================================
# SCRIPT DE LIMPEZA — Dropar tabelas customers e customer_addresses
# ============================================================================

set -e

echo "🧹 LIMPANDO TABELAS..."
echo ""

# Verificar se está no diretório correto
if [ ! -f "docker-compose.prod.yml" ]; then
    echo "❌ Erro: docker-compose.prod.yml não encontrado!"
    exit 1
fi

echo "⚠️  Este script vai DROPAR as tabelas:"
echo "   - customers"
echo "   - customer_addresses"
echo ""
echo "Pressione CTRL+C para cancelar ou ENTER para continuar..."
read

echo ""
echo "Dropando tabelas..."

docker compose -f docker-compose.prod.yml exec -T postgres psql -U saas_user -d saas_bras_production << 'EOF'
-- Dropar customer_addresses primeiro (por causa da foreign key)
DROP TABLE IF EXISTS customer_addresses CASCADE;

-- Dropar customers
DROP TABLE IF EXISTS customers CASCADE;

-- Verificar tabelas restantes
\dt

-- Listar migrations que foram executadas
SELECT * FROM migrations WHERE migration LIKE '%customers%';
EOF

echo ""
echo "Removendo registros das migrations..."

docker compose -f docker-compose.prod.yml exec -T postgres psql -U saas_user -d saas_bras_production << 'EOF'
-- Remover registros de migrations das tabelas customers
DELETE FROM migrations WHERE migration LIKE '%customers%' OR migration LIKE '%customer_addresses%';
EOF

echo ""
echo "✅ Limpeza concluída!"
echo ""
echo "Agora execute novamente:"
echo "   ./IMPLEMENTAR_BACKEND_V2.sh"
echo ""
