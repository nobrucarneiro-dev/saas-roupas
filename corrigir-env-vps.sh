#!/bin/bash
# Script para corrigir .env.production na VPS
# Execute: bash corrigir-env-vps.sh

set -e

echo "🔧 Corrigindo .env.production na VPS"
echo "======================================"
echo ""

# Verificar se está no diretório correto
if [ ! -f ".env.production" ]; then
    echo "❌ Erro: .env.production não encontrado!"
    echo "Execute este script de: /home/deploy/saas-bras-dev"
    exit 1
fi

# Fazer backup
BACKUP_FILE=".env.production.backup-$(date +%Y%m%d-%H%M%S)"
echo "📦 Fazendo backup: $BACKUP_FILE"
cp .env.production "$BACKUP_FILE"
echo "✅ Backup criado"
echo ""

# Aplicar correções
echo "🔄 Aplicando correções..."

# 1. FRONTEND_URL sem www
sed -i 's|FRONTEND_URL=https://www.feirafy.com.br|FRONTEND_URL=https://feirafy.com.br|g' .env.production
echo "✅ FRONTEND_URL corrigido"

# 2. NEXT_PUBLIC_APP_URL sem www
sed -i 's|NEXT_PUBLIC_APP_URL=https://www.feirafy.com.br|NEXT_PUBLIC_APP_URL=https://feirafy.com.br|g' .env.production
echo "✅ NEXT_PUBLIC_APP_URL corrigido"

# 3. MAIL_FROM_ADDRESS
sed -i 's|MAIL_FROM_ADDRESS=noreply@seudominio.com|MAIL_FROM_ADDRESS=noreply@feirafy.com.br|g' .env.production
echo "✅ MAIL_FROM_ADDRESS corrigido"

# 4. Remover ASSET_URL duplicado incorreto
sed -i '/ASSET_URL=https:\/\/api\.seudominio\.com/d' .env.production
echo "✅ ASSET_URL duplicado removido"

# 5. SSL_CERT_EMAIL
sed -i 's|SSL_CERT_EMAIL=seu-email@seudominio.com|SSL_CERT_EMAIL=bruno.carneiro977@gmail.com|g' .env.production
echo "✅ SSL_CERT_EMAIL corrigido"

echo ""
echo "======================================"
echo "📋 Verificando correções aplicadas:"
echo "======================================"
echo ""

echo "FRONTEND_URL:"
grep "FRONTEND_URL=" .env.production | head -1

echo "NEXT_PUBLIC_APP_URL:"
grep "NEXT_PUBLIC_APP_URL=" .env.production

echo "MAIL_FROM_ADDRESS:"
grep "MAIL_FROM_ADDRESS=" .env.production

echo "ASSET_URL (deve aparecer apenas 1 vez):"
grep "ASSET_URL=" .env.production

echo "SSL_CERT_EMAIL:"
grep "SSL_CERT_EMAIL=" .env.production

echo ""
echo "======================================"
echo "✅ Correções aplicadas com sucesso!"
echo "======================================"
echo ""
echo "🚀 PRÓXIMOS PASSOS:"
echo ""
echo "1. Rebuild do Next.js (OBRIGATÓRIO):"
echo "   docker compose -f docker-compose.prod.yml up -d --build nextjs"
echo ""
echo "2. Restart do Laravel:"
echo "   docker compose -f docker-compose.prod.yml restart laravel laravel-queue"
echo ""
echo "3. Limpar cache:"
echo "   docker compose -f docker-compose.prod.yml exec laravel php artisan config:cache"
echo "   docker compose -f docker-compose.prod.yml exec laravel php artisan route:cache"
echo ""
echo "4. Verificar variáveis no Next.js:"
echo "   docker compose -f docker-compose.prod.yml exec nextjs printenv | grep NEXT_PUBLIC"
echo ""
echo "📁 Backup salvo em: $BACKUP_FILE"
echo ""
