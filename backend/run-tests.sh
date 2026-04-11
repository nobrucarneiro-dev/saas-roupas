#!/bin/bash
# Script para rodar os testes feature do SaaS Roupas

echo "🧪 Rodando testes feature..."
echo ""

docker exec saas-roupas-laravel-1 php artisan test --testsuite=Feature

echo ""
echo "✅ Testes concluídos!"
