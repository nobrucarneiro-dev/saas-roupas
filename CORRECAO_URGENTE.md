# 🔧 CORREÇÃO URGENTE - 3 PROBLEMAS

## ❌ PROBLEMAS CONFIRMADOS:

1. **Link público** mostra "seudominio.com/oliveira" (esperado: "www.feirafy.com.br/oliveira")
2. **Imagens** retornam 404 (URLs quebradas)
3. **Página Equipe** com erro "client-side exception"

---

## 🎯 SOLUÇÃO RÁPIDA

### No servidor, execute:

```bash
cd /home/deploy/saas-bras-dev

# Pull das alterações
git pull origin main

# IMPORTANTE: Rebuild COMPLETO (frontend precisa ler .env.production)
docker compose -f docker-compose.prod.yml down

docker compose -f docker-compose.prod.yml up -d --build

# Aguardar containers iniciarem (2-3 min)
sleep 120

# Limpar cache
docker compose -f docker-compose.prod.yml exec laravel php artisan config:clear
docker compose -f docker-compose.prod.yml exec laravel php artisan cache:clear

# Verificar status
docker compose -f docker-compose.prod.yml ps
```

---

## 📋 CAUSA DOS PROBLEMAS

### 1️⃣ Link Público
**Problema:** Next.js não leu a variável `NEXT_PUBLIC_APP_URL` do `.env.production`

**Causa:** Variáveis `NEXT_PUBLIC_*` são compiladas no BUILD do Next.js

**Solução:** Rebuild completo dos containers (comando acima)

**Linha do código:**
```typescript
// frontend/app/painel/loja/page.tsx:225
const publicUrl = loja ? `${process.env.NEXT_PUBLIC_APP_URL ?? 'https://seudominio.com'}/${loja.slug}` : '';
```

### 2️⃣ Imagens Quebradas
**Logs mostram:** `404 (Not Found)` nas URLs das imagens

**Possíveis causas:**
- URLs das imagens no banco estão vazias ou com domínio errado
- Imagens não foram enviadas para o R2
- CORS do R2 não permite acesso

**Solução:** Verificar após rebuild

### 3️⃣ Página Equipe
**Erro:** "Application error: a client-side exception has occurred"

**Causa provável:** API retornando erro ou estrutura de dados incorreta

**Solução:** Verificar logs após rebuild

---

## ✅ APÓS O REBUILD, TESTAR:

### 1. Link Público
```
URL: https://www.feirafy.com.br/painel/loja
```
**Resultado esperado:**
```
Link público: https://www.feirafy.com.br/oliveira
```

### 2. Imagens
```
URL: https://www.feirafy.com.br/painel/produtos
```
**Resultado esperado:**
- Miniaturas aparecendo (não ícone quebrado)

### 3. Página Equipe
```
URL: https://www.feirafy.com.br/painel/equipe
```
**Resultado esperado:**
- Página carrega sem erro

---

## 🔍 SE AS IMAGENS AINDA NÃO APARECEREM

### Verificar URLs no banco:
```bash
docker compose -f docker-compose.prod.yml exec postgres psql -U saas_user -d saas_bras_production

SELECT id, name, images FROM products WHERE tenant_id = (SELECT id FROM tenants WHERE slug = 'oliveira') LIMIT 5;

\q
```

### Se images estiver vazio ou com URLs erradas:
**Será necessário re-upload das imagens pelo painel**

1. Acesse: https://www.feirafy.com.br/painel/produtos
2. Clique em "Editar" em cada produto
3. Faça re-upload das imagens
4. Salve

---

## 🆘 SE PÁGINA EQUIPE CONTINUAR COM ERRO

### Ver logs do Laravel:
```bash
docker compose -f docker-compose.prod.yml logs laravel --tail=50 | grep -i error
```

### Ver logs do Next.js:
```bash
docker compose -f docker-compose.prod.yml logs nextjs --tail=50
```

### Testar endpoint direto:
```bash
# No terminal do servidor
curl -H "Cookie: laravel_session=SEU_COOKIE" https://api.feirafy.com.br/api/painel/equipe
```

---

## ⚡ RESUMO DO QUE VAI ACONTECER

1. **Git pull** - Baixa correções do AdminController e AnalyticsController
2. **Down** - Para todos os containers
3. **Up --build** - Reconstrói imagens (Next.js vai ler .env.production)
4. **Sleep 120** - Aguarda containers iniciarem
5. **Cache clear** - Limpa cache do Laravel
6. **ps** - Verifica se todos subiram

**Tempo estimado:** 3-5 minutos

---

## ⏰ TEMPO DE BUILD

Durante o `docker compose up -d --build`:
- Backend Laravel: ~1 min
- Frontend Next.js: ~2-4 min
- Outros serviços: ~30s

**Não interrompa o processo!**

---

## 📊 COMANDOS PARA COPIAR (em sequência)

```bash
cd /home/deploy/saas-bras-dev
git pull origin main
docker compose -f docker-compose.prod.yml down
docker compose -f docker-compose.prod.yml up -d --build
sleep 120
docker compose -f docker-compose.prod.yml exec laravel php artisan config:clear
docker compose -f docker-compose.prod.yml exec laravel php artisan cache:clear
docker compose -f docker-compose.prod.yml ps
```

---

## 🎯 CHECKLIST PÓS-DEPLOY

- [ ] Link público correto (www.feirafy.com.br/oliveira)
- [ ] Dashboard mostra números (não NaN)
- [ ] Métricas admin carregam
- [ ] Página equipe abre sem erro
- [ ] Imagens aparecem (ou identificar problema)

**Execute os comandos e me avise o resultado!** 🚀
