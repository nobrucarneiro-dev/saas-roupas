#!/bin/bash

# ============================================================================
# SCRIPT DE REBUILD FRONTEND — Correções Sessão 4
# ============================================================================
# Este script faz rebuild do frontend Next.js com as correções aplicadas:
# - Bug do preço NaN corrigido
# - Carrinho com lógica PLUS/BASIC
# - Páginas de checkout implementadas
# ============================================================================

set -e

echo "🚀 Iniciando rebuild do frontend..."
echo ""

# Verificar se está no diretório correto
if [ ! -f "docker-compose.prod.yml" ]; then
    echo "❌ Erro: docker-compose.prod.yml não encontrado!"
    echo "Execute este script no diretório raiz do projeto."
    exit 1
fi

# Parar container Next.js
echo "⏸️  Parando container Next.js..."
docker compose -f docker-compose.prod.yml stop nextjs

# Rebuild com cache invalidado
echo "🔨 Fazendo rebuild do Next.js (pode levar alguns minutos)..."
docker compose -f docker-compose.prod.yml build --no-cache nextjs

# Subir container
echo "▶️  Subindo container Next.js..."
docker compose -f docker-compose.prod.yml up -d nextjs

# Aguardar container inicializar
echo "⏳ Aguardando container inicializar..."
sleep 10

# Verificar logs
echo ""
echo "📋 Últimas linhas do log:"
docker compose -f docker-compose.prod.yml logs --tail=20 nextjs

# Verificar se está rodando
echo ""
if docker compose -f docker-compose.prod.yml ps nextjs | grep -q "Up"; then
    echo "✅ Frontend Next.js rodando com sucesso!"
    echo ""
    echo "🔗 URLs:"
    echo "   - Loja pública: https://feirafy.com.br/oliveira"
    echo "   - Checkout: https://feirafy.com.br/oliveira/checkout"
    echo "   - Login cliente: https://feirafy.com.br/oliveira/entrar"
    echo ""
    echo "📝 Verificações necessárias:"
    echo "   1. Preço exibindo corretamente (não 'R\$ NaN')"
    echo "   2. Carrinho plano PLUS mostra 'Finalizar compra'"
    echo "   3. Carrinho plano BASIC mostra 'WhatsApp'"
    echo ""
else
    echo "❌ Erro: Container não está rodando!"
    echo "Verifique os logs acima para detalhes."
    exit 1
fi

echo "✨ Rebuild concluído!"
