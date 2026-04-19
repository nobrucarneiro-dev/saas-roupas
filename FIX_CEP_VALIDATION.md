# CORREÇÃO — Bug de validação do CEP

## 🐛 Problema:
CEP válido retornando "CEP não encontrado"

**Exemplo:** CEP `06192-150` (Osasco/SP) válido mas não funcionava

## 🔍 Causa:
Rota definida como `/{slug}/cep/{cep}` mas controller aceitando apenas 1 parâmetro

**Rota:** `GET /{slug}/cep/{cep}`  
**Controller antes:** `public function show(string $cep)` ❌  
**Controller depois:** `public function show(string $slug, string $cep)` ✅

## ✅ Solução:
Adicionado parâmetro `$slug` no método `show()` do `CepController`

**Arquivo modificado:**
- `backend/app/Http/Controllers/Publico/CepController.php`

## 🚀 Deploy:

```bash
# 1. Commit local
cd /home/nobrucarneiro/develop/SaaS-roupas
git add backend/app/Http/Controllers/Publico/CepController.php
git commit -m "fix: corrigir validação de CEP - aceitar parâmetro slug"
git push origin main

# 2. Na VPS
ssh root@srv-88bits
cd /home/deploy/saas-bras-dev

# Puxar código
git pull origin main

# Restart do Laravel (necessário para carregar controller atualizado)
docker compose -f docker-compose.prod.yml restart laravel laravel-queue

# Limpar cache
docker compose -f docker-compose.prod.yml exec laravel php artisan route:cache
docker compose -f docker-compose.prod.yml exec laravel php artisan config:cache

# Aguardar containers ficarem healthy
sleep 20

# Verificar status
docker compose -f docker-compose.prod.yml ps
```

## 🧪 Teste:
1. Acessar: `https://feirafy.com.br/oliveira/checkout`
2. Digitar CEP: `06192-150`
3. Clicar em "Buscar"
4. **Resultado esperado:** Rua, bairro, cidade e estado preenchidos ✅

---

**Status:** ✅ Corrigido  
**Tempo de deploy:** ~30 segundos
