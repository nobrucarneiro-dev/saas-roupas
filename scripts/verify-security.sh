#!/bin/bash
# Script para verificar segurança antes de push no GitHub

echo "🔒 VERIFICAÇÃO DE SEGURANÇA - GitHub Push"
echo "=========================================="
echo ""

# Cores
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

ERRORS=0

# 1. Verificar arquivos .env
echo "📁 Verificando arquivos .env..."
if [ -f .env ]; then
    echo -e "${RED}❌ ENCONTRADO: .env na raiz${NC}"
    ERRORS=$((ERRORS+1))
fi

if [ -f .env.production ]; then
    echo -e "${RED}❌ ENCONTRADO: .env.production na raiz${NC}"
    ERRORS=$((ERRORS+1))
fi

if [ -f backend/.env ]; then
    echo -e "${RED}❌ ENCONTRADO: backend/.env${NC}"
    ERRORS=$((ERRORS+1))
fi

if [ -f frontend/.env.local ]; then
    echo -e "${RED}❌ ENCONTRADO: frontend/.env.local${NC}"
    ERRORS=$((ERRORS+1))
fi

if [ $ERRORS -eq 0 ]; then
    echo -e "${GREEN}✅ Nenhum arquivo .env sensível encontrado${NC}"
fi

# 2. Verificar o que será commitado
echo ""
echo "📋 Verificando arquivos staged..."
STAGED=$(git diff --cached --name-only | grep -E '\.env$|\.env\.production$|\.key$|\.pem$|\.sql$|\.crt$')
if [ -n "$STAGED" ]; then
    echo -e "${RED}❌ ARQUIVOS SENSÍVEIS NO STAGE:${NC}"
    echo "$STAGED"
    ERRORS=$((ERRORS+1))
else
    echo -e "${GREEN}✅ Nenhum arquivo sensível no stage${NC}"
fi

# 3. Verificar backups
echo ""
echo "💾 Verificando backups..."
if [ -d backups ] && [ "$(ls -A backups 2>/dev/null)" ]; then
    echo -e "${YELLOW}⚠️  Diretório backups/ contém arquivos${NC}"
    echo "   (Deve estar no .gitignore, mas verifique)"
fi

# 4. Verificar certificados SSL
echo ""
echo "🔐 Verificando certificados SSL..."
if [ -d docker/nginx/certbot/conf ] && [ "$(ls -A docker/nginx/certbot/conf 2>/dev/null)" ]; then
    echo -e "${YELLOW}⚠️  Certificados SSL encontrados${NC}"
    echo "   (Deve estar no .gitignore, mas verifique)"
fi

# Resultado final
echo ""
echo "=========================================="
if [ $ERRORS -eq 0 ]; then
    echo -e "${GREEN}✅ TUDO OK! Seguro para fazer push${NC}"
    echo ""
    echo "Próximos comandos:"
    echo "  git add ."
    echo "  git commit -m 'feat: commit message'"
    echo "  git push origin main"
    exit 0
else
    echo -e "${RED}❌ ENCONTRADOS $ERRORS PROBLEMAS${NC}"
    echo ""
    echo "NÃO faça push até corrigir!"
    echo ""
    echo "Para remover arquivo do stage:"
    echo "  git reset HEAD <arquivo>"
    exit 1
fi
