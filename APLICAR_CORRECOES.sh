#!/bin/bash

# 🔧 Script de Correções - SaaS Roupas
# Execute este script NO SERVIDOR (root@161.35.50.140)

set -e

echo "================================================"
echo "🚀 Iniciando correções no servidor..."
echo "================================================"

cd /root/saas-bras

echo ""
echo "📥 1. Fazendo pull das últimas alterações..."
git pull origin main

echo ""
echo "⚙️ 2. Adicionando variável PUBLIC_URL no .env..."
cd /var/www

# Verificar se PUBLIC_URL já existe
if grep -q "^PUBLIC_URL=" .env; then
    echo "   ✅ PUBLIC_URL já existe no .env"
else
    # Adicionar PUBLIC_URL após FRONTEND_URL
    sed -i '/^FRONTEND_URL=/a PUBLIC_URL=https://feirafy.com.br' .env
    echo "   ✅ PUBLIC_URL adicionada ao .env"
fi

echo ""
echo "🔄 3. Parando containers..."
cd /root/saas-bras
docker compose -f docker-compose.prod.yml down

echo ""
echo "🏗️ 4. Reconstruindo containers..."
docker compose -f docker-compose.prod.yml up -d --build

echo ""
echo "⏳ 5. Aguardando containers iniciarem (30s)..."
sleep 30

echo ""
echo "🧹 6. Limpando cache do Laravel..."
docker compose -f docker-compose.prod.yml exec -T backend php artisan config:clear
docker compose -f docker-compose.prod.yml exec -T backend php artisan cache:clear
docker compose -f docker-compose.prod.yml exec -T backend php artisan route:clear

echo ""
echo "📊 7. Verificando status dos containers..."
docker compose -f docker-compose.prod.yml ps

echo ""
echo "================================================"
echo "✅ Correções aplicadas com sucesso!"
echo "================================================"
echo ""
echo "📝 Próximos passos:"
echo "1. Acesse https://feirafy.com.br/painel/loja"
echo "2. Verifique se o 'Link público' está correto"
echo "3. Teste login como super_admin"
echo "4. Teste a página de Equipe"
echo ""
echo "🔍 Ver logs (se necessário):"
echo "   docker compose -f docker-compose.prod.yml logs -f backend"
echo ""
