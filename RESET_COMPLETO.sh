#!/bin/bash

# ============================================================================
# RESET COMPLETO — Limpar tudo e começar do zero
# ============================================================================

set -e

echo "🔄 RESET COMPLETO DO BACKEND CHECKOUT"
echo "======================================"
echo ""

# Verificar se está no diretório correto
if [ ! -f "docker-compose.prod.yml" ]; then
    echo "❌ Erro: docker-compose.prod.yml não encontrado!"
    exit 1
fi

echo "⚠️  Este script vai:"
echo "   1. Dropar tabelas customers e customer_addresses"
echo "   2. Restaurar routes/api.php do backup"
echo "   3. Remover registros de migrations"
echo "   4. Deixar tudo pronto para executar IMPLEMENTAR_BACKEND_V2.sh"
echo ""
echo "Pressione CTRL+C para cancelar ou ENTER para continuar..."
read

echo ""
echo "════════════════════════════════════════"
echo "PASSO 1/3: Limpando tabelas..."
echo "════════════════════════════════════════"

docker compose -f docker-compose.prod.yml exec -T postgres psql -U saas_user -d saas_bras_production << 'EOF'
DROP TABLE IF EXISTS customer_addresses CASCADE;
DROP TABLE IF EXISTS customers CASCADE;
DELETE FROM migrations WHERE migration LIKE '%customers%' OR migration LIKE '%customer_addresses%';
\echo 'Tabelas removidas!'
EOF

echo ""
echo "════════════════════════════════════════"
echo "PASSO 2/3: Restaurando routes/api.php..."
echo "════════════════════════════════════════"

if docker compose -f docker-compose.prod.yml exec laravel test -f routes/api.php.backup; then
    docker compose -f docker-compose.prod.yml exec laravel cp routes/api.php.backup routes/api.php
    echo "✅ routes/api.php restaurado!"
else
    echo "⚠️  Backup não encontrado, mas tudo bem..."
fi

echo ""
echo "════════════════════════════════════════"
echo "PASSO 3/3: Removendo arquivos criados..."
echo "════════════════════════════════════════"

# Remover models criados
docker compose -f docker-compose.prod.yml exec laravel bash -c "
rm -f app/Models/Customer.php
rm -f app/Models/CustomerAddress.php
echo 'Models removidos!'
"

# Remover controllers criados  
docker compose -f docker-compose.prod.yml exec laravel bash -c "
rm -f app/Http/Controllers/CustomerAuthController.php
rm -f app/Http/Controllers/CepController.php
echo 'Controllers removidos!'
"

# Remover migrations criadas
docker compose -f docker-compose.prod.yml exec laravel bash -c "
rm -f database/migrations/*create_customers_table.php
rm -f database/migrations/*create_customer_addresses_table.php
echo 'Migrations removidas!'
"

echo ""
echo "════════════════════════════════════════"
echo "✅ RESET COMPLETO!"
echo "════════════════════════════════════════"
echo ""
echo "Agora execute:"
echo "   ./IMPLEMENTAR_BACKEND_V2.sh"
echo ""
