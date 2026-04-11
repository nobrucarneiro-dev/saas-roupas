#!/bin/bash
# Script de deploy de atualização (após deploy inicial)

set -e

echo "🔄 Deploy de atualização..."

# Cores
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Pull do código
echo -e "${YELLOW}📥 Fazendo pull do código...${NC}"
git pull origin main

# Rebuild das imagens
echo -e "${YELLOW}🏗️  Rebuilding imagens...${NC}"
docker-compose -f docker-compose.prod.yml build

# Colocar em modo manutenção
echo -e "${YELLOW}🔧 Ativando modo manutenção...${NC}"
docker-compose -f docker-compose.prod.yml exec -T laravel php artisan down --retry=60

# Parar workers
echo -e "${YELLOW}⏸️  Parando workers...${NC}"
docker-compose -f docker-compose.prod.yml stop laravel-queue laravel-scheduler

# Rodar migrations
echo -e "${YELLOW}📊 Rodando migrations...${NC}"
docker-compose -f docker-compose.prod.yml exec -T laravel php artisan migrate --force

# Limpar e reconstruir caches
echo -e "${YELLOW}🧹 Limpando caches...${NC}"
docker-compose -f docker-compose.prod.yml exec -T laravel php artisan cache:clear
docker-compose -f docker-compose.prod.yml exec -T laravel php artisan config:cache
docker-compose -f docker-compose.prod.yml exec -T laravel php artisan route:cache
docker-compose -f docker-compose.prod.yml exec -T laravel php artisan view:cache

# Restart de todos os serviços
echo -e "${YELLOW}🔄 Reiniciando serviços...${NC}"
docker-compose -f docker-compose.prod.yml up -d --force-recreate

# Aguardar serviços
echo -e "${YELLOW}⏳ Aguardando serviços...${NC}"
sleep 10

# Tirar do modo manutenção
echo -e "${YELLOW}✅ Desativando modo manutenção...${NC}"
docker-compose -f docker-compose.prod.yml exec -T laravel php artisan up

# Verificar status
echo -e "${YELLOW}🔍 Verificando status...${NC}"
docker-compose -f docker-compose.prod.yml ps

echo ""
echo -e "${GREEN}✅ Deploy de atualização concluído!${NC}"
echo ""
echo "Verifique os logs:"
echo "  docker-compose -f docker-compose.prod.yml logs -f"
