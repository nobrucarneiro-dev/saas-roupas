#!/bin/bash
# Script de deploy inicial para produção

set -e

echo "🚀 Iniciando deploy de produção..."

# Cores
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Verificar se .env.production existe
if [ ! -f .env.production ]; then
    echo -e "${RED}❌ Arquivo .env.production não encontrado!${NC}"
    echo "Copie o arquivo .env.production.example e configure:"
    echo "cp .env.production.example .env.production"
    exit 1
fi

# Verificar domínios configurados
echo -e "${YELLOW}📋 Verificando configurações...${NC}"
source .env.production

if [ -z "$SSL_DOMAIN" ]; then
    echo -e "${RED}❌ SSL_DOMAIN não configurado no .env.production${NC}"
    exit 1
fi

# Criar diretórios necessários
echo -e "${YELLOW}📁 Criando diretórios...${NC}"
mkdir -p docker/nginx/ssl
mkdir -p docker/nginx/certbot/conf
mkdir -p docker/nginx/certbot/www
mkdir -p backend/storage/logs
mkdir -p backend/storage/framework/{cache,sessions,views}
mkdir -p backend/bootstrap/cache

# Configurar permissões
echo -e "${YELLOW}🔐 Configurando permissões...${NC}"
chmod -R 775 backend/storage backend/bootstrap/cache
chmod +x docker/laravel/php-fpm-healthcheck

# Gerar APP_KEY se não existir
if grep -q "APP_KEY=base64:GERE_UMA_NOVA_KEY" .env.production; then
    echo -e "${YELLOW}🔑 Gerando APP_KEY...${NC}"
    docker-compose -f docker-compose.prod.yml run --rm laravel php artisan key:generate --force
fi

# Build das imagens
echo -e "${YELLOW}🏗️  Building imagens Docker...${NC}"
docker-compose -f docker-compose.prod.yml build --no-cache

# Subir apenas banco e redis primeiro
echo -e "${YELLOW}🗄️  Iniciando banco de dados...${NC}"
docker-compose -f docker-compose.prod.yml up -d postgres redis

# Aguardar banco ficar pronto
echo -e "${YELLOW}⏳ Aguardando banco de dados...${NC}"
sleep 10

# Rodar migrations
echo -e "${YELLOW}📊 Rodando migrations...${NC}"
docker-compose -f docker-compose.prod.yml run --rm laravel php artisan migrate --force

# Rodar seeders (apenas super admin)
echo -e "${YELLOW}🌱 Criando super admin...${NC}"
docker-compose -f docker-compose.prod.yml run --rm laravel php artisan db:seed --class=SuperAdminSeeder --force

# Limpar caches
echo -e "${YELLOW}🧹 Limpando caches...${NC}"
docker-compose -f docker-compose.prod.yml run --rm laravel php artisan cache:clear
docker-compose -f docker-compose.prod.yml run --rm laravel php artisan config:cache
docker-compose -f docker-compose.prod.yml run --rm laravel php artisan route:cache
docker-compose -f docker-compose.prod.yml run --rm laravel php artisan view:cache

# Subir todos os serviços
echo -e "${YELLOW}🚀 Subindo todos os serviços...${NC}"
docker-compose -f docker-compose.prod.yml up -d

# Aguardar serviços ficarem prontos
echo -e "${YELLOW}⏳ Aguardando serviços...${NC}"
sleep 15

# Verificar status
echo -e "${YELLOW}🔍 Verificando status dos serviços...${NC}"
docker-compose -f docker-compose.prod.yml ps

# Obter certificados SSL
echo ""
echo -e "${YELLOW}🔒 IMPORTANTE: Configure SSL agora!${NC}"
echo "Execute o script de SSL:"
echo "  ./scripts/setup-ssl.sh"

echo ""
echo -e "${GREEN}✅ Deploy inicial concluído!${NC}"
echo ""
echo "Próximos passos:"
echo "1. Execute: ./scripts/setup-ssl.sh"
echo "2. Configure DNS para apontar para este servidor"
echo "3. Teste a API: https://api.$SSL_DOMAIN/health"
echo "4. Teste o frontend: https://$SSL_DOMAIN"
echo ""
echo "Logs:"
echo "  docker-compose -f docker-compose.prod.yml logs -f"
