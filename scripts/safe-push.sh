#!/bin/bash
# 🚀 PUSH SEGURO PARA GITHUB
# Execute este script para fazer push com verificação de segurança

set -e

# Cores
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}🚀 PUSH SEGURO PARA GITHUB${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# 1. Verificar segurança
echo -e "${YELLOW}1️⃣  Verificando segurança...${NC}"
./scripts/verify-security.sh
if [ $? -ne 0 ]; then
    echo -e "${RED}❌ Verificação de segurança falhou!${NC}"
    exit 1
fi
echo ""

# 2. Adicionar arquivos
echo -e "${YELLOW}2️⃣  Adicionando arquivos...${NC}"
git add .
echo -e "${GREEN}✅ Arquivos adicionados${NC}"
echo ""

# 3. Mostrar o que será commitado
echo -e "${YELLOW}3️⃣  Arquivos que serão commitados:${NC}"
git status --short
echo ""

# 4. Verificar novamente no stage
echo -e "${YELLOW}4️⃣  Verificação final no stage...${NC}"
STAGED_SENSITIVE=$(git diff --cached --name-only | grep -E '\.env$|\.env\.production$|\.key$|\.pem$|\.sql$')
if [ -n "$STAGED_SENSITIVE" ]; then
    echo -e "${RED}❌ ARQUIVOS SENSÍVEIS NO STAGE:${NC}"
    echo "$STAGED_SENSITIVE"
    echo ""
    echo "Removendo do stage..."
    echo "$STAGED_SENSITIVE" | while read file; do
        git reset HEAD "$file"
        echo "  Removido: $file"
    done
    echo -e "${RED}❌ Por favor, revise e execute novamente${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Nenhum arquivo sensível no stage${NC}"
echo ""

# 5. Commit
echo -e "${YELLOW}5️⃣  Fazendo commit...${NC}"
read -p "Mensagem do commit: " COMMIT_MSG
if [ -z "$COMMIT_MSG" ]; then
    COMMIT_MSG="feat: atualização do projeto"
fi
git commit -m "$COMMIT_MSG"
echo -e "${GREEN}✅ Commit realizado${NC}"
echo ""

# 6. Push
echo -e "${YELLOW}6️⃣  Fazendo push...${NC}"
git push origin main
echo -e "${GREEN}✅ Push concluído!${NC}"
echo ""

echo -e "${BLUE}========================================${NC}"
echo -e "${GREEN}🎉 SUCESSO!${NC}"
echo ""
echo "Seu código está no GitHub!"
echo "Verifique em: $(git remote get-url origin)"
echo -e "${BLUE}========================================${NC}"
