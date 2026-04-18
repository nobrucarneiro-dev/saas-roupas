# 🚀 DEPLOY — Sessão 5: Correções Gerais

## ⚠️ IMPORTANTE: Ordem de Execução

Execute na ordem para evitar downtime:

---

## 1️⃣ REBUILD DO FRONTEND (obrigatório)

```bash
cd /home/nobrucarneiro/develop/SaaS-roupas

# Rebuild do Next.js para injetar NEXT_PUBLIC_APP_URL
docker compose -f docker-compose.prod.yml up -d --build nextjs
```

**Por quê?** Variáveis `NEXT_PUBLIC_*` são embutidas no bundle no momento do build.

**Tempo estimado:** 3-5 minutos

---

## 2️⃣ RESTART DO LARAVEL (obrigatório)

```bash
# Restart para carregar o novo CheckoutController
docker compose -f docker-compose.prod.yml restart laravel laravel-queue
```

**Por quê?** O `CheckoutController.php` foi criado e precisa ser carregado.

**Tempo estimado:** 10-15 segundos

---

## 3️⃣ LIMPAR CACHE DO LARAVEL

```bash
docker compose -f docker-compose.prod.yml exec laravel php artisan route:clear
docker compose -f docker-compose.prod.yml exec laravel php artisan route:cache
docker compose -f docker-compose.prod.yml exec laravel php artisan config:cache
docker compose -f docker-compose.prod.yml exec laravel php artisan view:clear
```

---

## 4️⃣ VERIFICAR SE TUDO ESTÁ FUNCIONANDO

### a) Verificar containers

```bash
docker compose -f docker-compose.prod.yml ps
```

**Todos devem estar "healthy" ou "running"**

### b) Verificar rotas

```bash
docker compose -f docker-compose.prod.yml exec laravel php artisan route:list --path=checkout
```

**Deve listar:**
- `POST api/{slug}/checkout/criar-preferencia`

### c) Verificar variáveis do frontend

```bash
docker compose -f docker-compose.prod.yml exec nextjs printenv | grep NEXT_PUBLIC
```

**Deve mostrar:**
```
NEXT_PUBLIC_API_URL=https://api.feirafy.com.br
NEXT_PUBLIC_APP_URL=https://feirafy.com.br
```

### d) Testar endpoint de health

```bash
curl https://api.feirafy.com.br/api/health
```

**Deve retornar:** `{"status":"ok"}`

---

## 5️⃣ (OPCIONAL) CORRIGIR CREATED_AT DE TENANTS ANTIGOS

Se algum tenant tiver `created_at` nulo:

```bash
docker compose -f docker-compose.prod.yml exec laravel php artisan tinker --execute="
\$tenants = App\Models\Tenant::whereNull('created_at')->get();
foreach (\$tenants as \$tenant) {
    \$tenant->created_at = \$tenant->updated_at ?? now();
    \$tenant->save();
    echo 'Corrigido: ' . \$tenant->slug . PHP_EOL;
}
"
```

---

## 6️⃣ MONITORAR LOGS

Abra em outro terminal:

```bash
docker compose -f docker-compose.prod.yml logs -f laravel nextjs
```

---

## ✅ TESTES EM PRODUÇÃO

### 1. Testar URL da loja pública

1. Acessar: `https://feirafy.com.br/painel/loja`
2. Verificar link público: deve exibir `https://feirafy.com.br/oliveira` ✅

### 2. Testar data de criação

1. Na mesma página (`/painel/loja`)
2. Verificar rodapé: "Loja criada em [DATA]" ou "Data não disponível" ✅

### 3. Testar preços no catálogo

1. Acessar: `https://feirafy.com.br/oliveira/produtos`
2. Verificar se preços exibem valores corretos (ex: R$ 89,90, não R$ NaN) ✅

### 4. Testar carrinho

1. Adicionar produto ao carrinho
2. Abrir carrinho (botão flutuante)
3. Verificar se total está correto ✅

### 5. Testar checkout (requer plano PLUS)

**Pré-requisitos:**
- Tenant com plano PLUS ativo
- Cliente final logado
- Token do Mercado Pago configurado

**Passos:**
1. Acessar `https://feirafy.com.br/oliveira/checkout`
2. Preencher endereço
3. Clicar em "Pagar com Mercado Pago"
4. Deve redirecionar para Mercado Pago ✅

---

## 🐛 SOLUÇÃO DE PROBLEMAS

### ❌ Erro: "URL ainda mostra seudominio.com"

**Causa:** Frontend não rebuildo.

**Solução:**
```bash
docker compose -f docker-compose.prod.yml up -d --build nextjs
```

---

### ❌ Erro: "Route [publico.checkout.criar-preferencia] not defined"

**Causa:** Laravel não reiniciado após criar CheckoutController.

**Solução:**
```bash
docker compose -f docker-compose.prod.yml restart laravel
docker compose -f docker-compose.prod.yml exec laravel php artisan route:cache
```

---

### ❌ Erro: "Pagamento online não configurado"

**Causa:** Token do Mercado Pago não configurado.

**Verificar:**
```bash
docker compose -f docker-compose.prod.yml exec laravel php artisan tinker --execute="
echo 'MP_ACCESS_TOKEN: ' . config('services.mercadopago.access_token') . PHP_EOL;
"
```

**Se retornar NULL:**
1. Abrir `.env.production`
2. Configurar:
   ```
   MP_ACCESS_TOKEN=APP_USR-seu-token-real
   MP_PUBLIC_KEY=APP_USR-seu-public-key-real
   ```
3. Reiniciar:
   ```bash
   docker compose -f docker-compose.prod.yml restart laravel
   ```

---

### ❌ Erro: "Preço ainda exibindo NaN"

**Causa:** Cache do browser ou backend retornando string.

**Solução:**
1. Limpar cache do browser (Ctrl+Shift+R)
2. Verificar no backend se ProductResource retorna float:
   ```bash
   docker compose -f docker-compose.prod.yml exec laravel php artisan tinker --execute="
   \$produto = App\Models\Product::first();
   echo 'Tipo do price: ' . gettype(\$produto->price) . PHP_EOL;
   "
   ```

---

### ❌ NextJS não inicia após rebuild

**Ver logs:**
```bash
docker compose -f docker-compose.prod.yml logs nextjs | tail -50
```

**Causa comum:** Erro de sintaxe no TypeScript.

**Solução:**
```bash
# Verificar localmente
cd frontend
npm run build
```

---

## 📊 COMANDOS ÚTEIS

### Ver logs em tempo real
```bash
docker compose -f docker-compose.prod.yml logs -f --tail=100 laravel nextjs
```

### Verificar uso de memória
```bash
docker stats
```

### Reiniciar tudo (último recurso)
```bash
docker compose -f docker-compose.prod.yml restart
```

### Verificar rotas registradas
```bash
docker compose -f docker-compose.prod.yml exec laravel php artisan route:list | grep -i checkout
```

---

## 📝 RESUMO DAS ALTERAÇÕES

### Arquivos modificados (frontend):
- ✅ `docker-compose.prod.yml`
- ✅ `docker/nextjs/Dockerfile.prod`
- ✅ `.env.production`
- ✅ `.env.production.example`
- ✅ `frontend/app/painel/loja/page.tsx`
- ✅ `frontend/app/[slug]/checkout/page.tsx`
- ✅ `frontend/app/[slug]/produtos/page.tsx`
- ✅ `frontend/app/[slug]/produtos/[produtoSlug]/page.tsx`
- ✅ `frontend/app/[slug]/page.tsx`
- ✅ `frontend/components/loja/CartDrawer.tsx`

### Arquivos criados (frontend):
- ✅ `frontend/lib/formatters.ts` — **NOVO**

### Arquivos modificados (backend):
- ✅ `backend/routes/api.php`

### Arquivos criados (backend):
- ✅ `backend/app/Http/Controllers/CheckoutController.php` — **NOVO**

---

## 🎯 CHECKLIST FINAL

- [ ] Frontend rebuildo (`nextjs`)
- [ ] Laravel reiniciado
- [ ] Cache do Laravel limpo
- [ ] Todos os containers "healthy"
- [ ] Rota de checkout existe
- [ ] URL da loja exibe `feirafy.com.br`
- [ ] Data válida ou "Data não disponível"
- [ ] Preços exibem valores corretos
- [ ] Carrinho calcula total corretamente
- [ ] Checkout redireciona para Mercado Pago (se PLUS)

---

**✅ Deploy concluído com sucesso!**
