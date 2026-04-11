#!/bin/bash
# Script de backup do banco de dados

set -e

echo "💾 Criando backup do banco de dados..."

# Cores
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Verificar .env.production
if [ ! -f .env.production ]; then
    echo -e "${RED}❌ Arquivo .env.production não encontrado!${NC}"
    exit 1
fi

source .env.production

# Criar diretório de backups
BACKUP_DIR="backups/$(date +%Y/%m)"
mkdir -p "$BACKUP_DIR"

# Nome do arquivo
BACKUP_FILE="$BACKUP_DIR/backup-$(date +%Y%m%d-%H%M%S).sql.gz"

# Criar backup
echo -e "${YELLOW}📦 Criando backup...${NC}"
docker-compose -f docker-compose.prod.yml exec -T postgres pg_dump \
    -U "$DB_USERNAME" \
    -d "$DB_DATABASE" \
    --clean \
    --if-exists \
    --create \
    | gzip > "$BACKUP_FILE"

if [ $? -eq 0 ]; then
    SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
    echo -e "${GREEN}✅ Backup criado com sucesso!${NC}"
    echo "Arquivo: $BACKUP_FILE"
    echo "Tamanho: $SIZE"
    
    # Limpar backups antigos (manter últimos 30 dias)
    echo -e "${YELLOW}🧹 Limpando backups antigos...${NC}"
    find backups/ -name "*.sql.gz" -mtime +30 -delete
    
    echo ""
    echo "Backups mantidos:"
    find backups/ -name "*.sql.gz" -mtime -30 | wc -l
else
    echo -e "${RED}❌ Erro ao criar backup!${NC}"
    exit 1
fi
