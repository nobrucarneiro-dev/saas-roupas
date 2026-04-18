#!/bin/bash

# ============================================================================
# SCRIPT DE LIMPEZA — Restaurar routes/api.php
# ============================================================================

set -e

echo "🧹 LIMPANDO routes/api.php..."
echo ""

# Verificar se está no diretório correto
if [ ! -f "docker-compose.prod.yml" ]; then
    echo "❌ Erro: docker-compose.prod.yml não encontrado!"
    exit 1
fi

echo "Verificando se existe backup..."
if docker compose -f docker-compose.prod.yml exec laravel test -f routes/api.php.backup; then
    echo "✅ Backup encontrado! Restaurando..."
    docker compose -f docker-compose.prod.yml exec laravel cp routes/api.php.backup routes/api.php
    echo "✅ routes/api.php restaurado do backup!"
else
    echo "⚠️  Backup não encontrado."
    echo ""
    echo "Removendo rotas duplicadas manualmente..."
    
    # Remover seções duplicadas do checkout plus
    docker compose -f docker-compose.prod.yml exec laravel bash -c "
    # Criar backup primeiro
    cp routes/api.php routes/api.php.backup
    
    # Remover tudo após a primeira ocorrência de 'ROTAS DO CHECKOUT PLUS'
    awk '
    /ROTAS DO CHECKOUT PLUS/ {
        if (found) next
        found = 1
    }
    {print}
    ' routes/api.php > routes/api.php.tmp && mv routes/api.php.tmp routes/api.php
    "
    
    echo "✅ Rotas duplicadas removidas!"
fi

echo ""
echo "Verificando estrutura do routes/api.php..."
docker compose -f docker-compose.prod.yml exec laravel tail -20 routes/api.php

echo ""
echo "✅ Limpeza concluída!"
echo ""
