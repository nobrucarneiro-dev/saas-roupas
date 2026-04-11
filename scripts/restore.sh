#!/bin/bash
# Script para restaurar backup do banco de dados

set -e

echo "♻️  Restaurando backup do banco de dados..."

# Cores
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Listar backups disponíveis
echo -e "${YELLOW}📋 Backups disponíveis:${NC}"
echo ""
find backups/ -name "*.sql.gz" | sort -r | nl
echo ""

# Selecionar backup
read -p "Digite o número do backup para restaurar: " backup_number

BACKUP_FILE=$(find backups/ -name "*.sql.gz" | sort -r | sed -n "${backup_number}p")

if [ -z "$BACKUP_FILE" ]; then
    echo -e "${RED}❌ Backup não encontrado!${NC}"
    exit 1
fi

echo ""
echo -e "${YELLOW}Arquivo selecionado: $BACKUP_FILE${NC}"
echo ""
echo -e "${RED}⚠️  ATENÇÃO: Esta operação irá SOBRESCREVER o banco atual!${NC}"
read -p "Tem certeza? (digite 'SIM' para confirmar): " confirm

if [ "$confirm" != "SIM" ]; then
    echo "Operação cancelada."
    exit 0
fi

# Verificar .env.production
if [ ! -f .env.production ]; then
    echo -e "${RED}❌ Arquivo .env.production não encontrado!${NC}"
    exit 1
fi

source .env.production

# Parar serviços que usam o banco
echo -e "${YELLOW}⏸️  Parando serviços...${NC}"
docker-compose -f docker-compose.prod.yml stop laravel laravel-queue laravel-scheduler

# Restaurar backup
echo -e "${YELLOW}♻️  Restaurando backup...${NC}"
gunzip < "$BACKUP_FILE" | docker-compose -f docker-compose.prod.yml exec -T postgres psql \
    -U "$DB_USERNAME" \
    -d postgres

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Backup restaurado com sucesso!${NC}"
    
    # Reiniciar serviços
    echo -e "${YELLOW}🔄 Reiniciando serviços...${NC}"
    docker-compose -f docker-compose.prod.yml up -d laravel laravel-queue laravel-scheduler
    
    echo ""
    echo -e "${GREEN}✅ Restauração concluída!${NC}"
else
    echo -e "${RED}❌ Erro ao restaurar backup!${NC}"
    exit 1
fi
