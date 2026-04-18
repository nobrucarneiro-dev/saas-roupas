#!/bin/bash
# Script de Deploy na VPS - Feirafy
# Execute este script NA VPS após fazer ssh

set -e  # Para em caso de erro

echo "================================================"
echo "🚀 DEPLOY FEIRAFY - VPS"
echo "================================================"
echo ""

# Cores para output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Diretório do projeto na VPS (ajuste conforme necessário)
# Use o diretório atual se já estiver nele
if [ -f "docker-compose.prod.yml" ]; then
    PROJECT_DIR=$(pwd)
    echo "✅ Usando diretório atual: $PROJECT_DIR"
else
    PROJECT_DIR="/home/deploy/saas-bras-dev"
    cd $PROJECT_DIR
fi

echo -e "${YELLOW}📥 PASSO 1: Git Pull${NC}"
git pull origin main
echo -e "${GREEN}✅ Git pull concluído${NC}"
echo ""

echo -e "${YELLOW}🛑 PASSO 2: Parar containers${NC}"
docker compose -f docker-compose.prod.yml down
echo -e "${GREEN}✅ Containers parados${NC}"
echo ""

echo -e "${YELLOW}🗑️  PASSO 3: Limpar cache Docker${NC}"
docker system prune -af --volumes
echo -e "${GREEN}✅ Cache limpo${NC}"
echo ""

echo -e "${YELLOW}🔨 PASSO 4: Build sem cache${NC}"
docker compose -f docker-compose.prod.yml build --no-cache
echo -e "${GREEN}✅ Build concluído${NC}"
echo ""

echo -e "${YELLOW}🔐 PASSO 5: Criar certificados SSL auto-assinados${NC}"
mkdir -p docker/nginx/ssl
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout docker/nginx/ssl/privkey.pem \
  -out docker/nginx/ssl/fullchain.pem \
  -subj "/C=BR/ST=SP/L=SaoPaulo/O=Feirafy/CN=feirafy.com.br" \
  2>/dev/null
echo -e "${GREEN}✅ Certificados auto-assinados criados${NC}"
echo ""

echo -e "${YELLOW}⚠️  IMPORTANTE: Parar nginx do systemd se existir${NC}"
systemctl stop nginx 2>/dev/null || echo "Nginx systemd não está rodando"
systemctl disable nginx 2>/dev/null || echo "Nginx systemd já desabilitado"
echo ""

echo -e "${YELLOW}🚀 PASSO 6: Iniciar containers${NC}"
docker compose -f docker-compose.prod.yml up -d
echo -e "${GREEN}✅ Containers iniciados${NC}"
echo ""

echo -e "${YELLOW}⏳ PASSO 7: Aguardar containers ficarem healthy (60s)${NC}"
sleep 60
echo ""

echo -e "${YELLOW}📊 PASSO 8: Status dos containers${NC}"
docker compose -f docker-compose.prod.yml ps
echo ""

echo -e "${YELLOW}🧪 PASSO 9: Testes de validação${NC}"
echo ""

# Teste Redis
echo -n "Redis: "
if docker compose -f docker-compose.prod.yml exec -T laravel php artisan tinker --execute="use Illuminate\Support\Facades\Redis; Redis::ping(); echo 'OK';" 2>/dev/null | grep -q "OK"; then
    echo -e "${GREEN}✅ OK${NC}"
else
    echo -e "${RED}❌ ERRO${NC}"
fi

# Teste API
echo -n "API /oliveira: "
API_STATUS=$(curl -s -o /dev/null -w "%{http_code}" https://api.feirafy.com.br/api/oliveira -k)
if [ "$API_STATUS" = "200" ]; then
    echo -e "${GREEN}✅ $API_STATUS${NC}"
else
    echo -e "${RED}❌ $API_STATUS${NC}"
fi

# Teste loja pública
echo -n "Loja pública: "
SITE_STATUS=$(curl -s -o /dev/null -w "%{http_code}" https://feirafy.com.br/oliveira -k)
if [ "$SITE_STATUS" = "200" ]; then
    echo -e "${GREEN}✅ $SITE_STATUS${NC}"
else
    echo -e "${RED}❌ $SITE_STATUS${NC}"
fi

echo ""
echo "================================================"
echo -e "${GREEN}✅ DEPLOY CONCLUÍDO!${NC}"
echo "================================================"
echo ""
echo -e "${YELLOW}📝 PRÓXIMOS PASSOS (OPCIONAL):${NC}"
echo ""
echo "Para obter certificado SSL VÁLIDO do Let's Encrypt:"
echo ""
echo "docker compose -f docker-compose.prod.yml run --rm certbot certonly \\"
echo "  --webroot --webroot-path=/var/www/certbot \\"
echo "  --email seu-email@dominio.com \\"
echo "  --agree-tos --no-eff-email \\"
echo "  -d feirafy.com.br -d www.feirafy.com.br -d api.feirafy.com.br"
echo ""
echo "Depois edite docker/nginx/prod.conf e troque:"
echo "  ssl_certificate /etc/nginx/ssl/fullchain.pem;"
echo "Por:"
echo "  ssl_certificate /etc/letsencrypt/live/feirafy.com.br/fullchain.pem;"
echo ""
echo "E reinicie o nginx:"
echo "  docker compose -f docker-compose.prod.yml restart nginx"
echo ""
