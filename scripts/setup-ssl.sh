#!/bin/bash
# Script para configurar certificados SSL com Let's Encrypt

set -e

echo "🔒 Configurando SSL com Let's Encrypt..."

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

# Verificar variáveis
if [ -z "$SSL_DOMAIN" ] || [ -z "$SSL_CERT_EMAIL" ]; then
    echo -e "${RED}❌ SSL_DOMAIN ou SSL_CERT_EMAIL não configurados!${NC}"
    exit 1
fi

# Separar domínios
IFS=',' read -ra DOMAINS <<< "$SSL_DOMAIN"

# Construir parâmetros -d para certbot
DOMAIN_ARGS=""
for domain in "${DOMAINS[@]}"; do
    domain=$(echo "$domain" | xargs) # trim whitespace
    DOMAIN_ARGS="$DOMAIN_ARGS -d $domain"
done

echo -e "${YELLOW}📋 Domínios configurados:${NC}"
for domain in "${DOMAINS[@]}"; do
    echo "  - $domain"
done

echo ""
echo -e "${YELLOW}📧 Email: $SSL_CERT_EMAIL${NC}"
echo ""

# Verificar se nginx está rodando
if ! docker-compose -f docker-compose.prod.yml ps nginx | grep -q "Up"; then
    echo -e "${RED}❌ Nginx não está rodando!${NC}"
    echo "Execute primeiro: docker-compose -f docker-compose.prod.yml up -d nginx"
    exit 1
fi

# Opção: staging ou produção
echo "Escolha o ambiente:"
echo "1) Staging (teste - não conta no limite)"
echo "2) Produção (certificado real)"
read -p "Opção (1 ou 2): " env_choice

STAGING_ARG=""
if [ "$env_choice" == "1" ]; then
    STAGING_ARG="--staging"
    echo -e "${YELLOW}⚠️  Modo STAGING selecionado${NC}"
fi

# Requisitar certificado
echo ""
echo -e "${YELLOW}🔐 Requisitando certificado...${NC}"
docker-compose -f docker-compose.prod.yml run --rm certbot certonly \
    --webroot \
    --webroot-path=/var/www/certbot \
    --email "$SSL_CERT_EMAIL" \
    --agree-tos \
    --no-eff-email \
    $STAGING_ARG \
    $DOMAIN_ARGS

if [ $? -ne 0 ]; then
    echo -e "${RED}❌ Erro ao obter certificado!${NC}"
    echo ""
    echo "Possíveis causas:"
    echo "1. DNS não está apontando para este servidor"
    echo "2. Firewall bloqueando portas 80/443"
    echo "3. Domínio inválido"
    echo ""
    echo "Teste manualmente:"
    echo "  curl http://${DOMAINS[0]}/.well-known/acme-challenge/test"
    exit 1
fi

# Recarregar nginx
echo -e "${YELLOW}🔄 Recarregando Nginx...${NC}"
docker-compose -f docker-compose.prod.yml exec nginx nginx -s reload

echo ""
echo -e "${GREEN}✅ SSL configurado com sucesso!${NC}"
echo ""
echo "Certificados em: docker/nginx/certbot/conf/live/"
echo ""
echo "Teste os domínios:"
for domain in "${DOMAINS[@]}"; do
    domain=$(echo "$domain" | xargs)
    echo "  curl -I https://$domain"
done
echo ""
echo "Renovação automática: certbot renew (a cada 12h)"
