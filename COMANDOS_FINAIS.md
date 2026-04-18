# 🔧 COMANDOS FINAIS - ESTRUTURA CORRETA

## ✅ Você está em: `/home/deploy/saas-bras-dev`

---

## 1️⃣ PULL DAS ALTERAÇÕES

```bash
git pull origin main
```

**Resultado esperado:**
```
Updating XXXXXX..7cf615b
Fast-forward
 4 files changed, 375 insertions(+)
```

---

## 2️⃣ ADICIONAR PUBLIC_URL NO .env.production

```bash
sed -i '/^FRONTEND_URL=/a PUBLIC_URL=https://www.feirafy.com.br' .env.production
```

**Verificar se foi adicionado:**

```bash
grep -A 2 "FRONTEND_URL" .env.production
```

**Resultado esperado:**
```
FRONTEND_URL=https://www.feirafy.com.br
PUBLIC_URL=https://www.feirafy.com.br
NEXT_PUBLIC_API_URL=https://api.feirafy.com.br
```

---

## 3️⃣ PARAR CONTAINERS

```bash
docker compose -f docker-compose.prod.yml down
```

**Resultado esperado:**
```
[+] Running X/X
 ✔ Container ... Removed
```

---

## 4️⃣ RECONSTRUIR CONTAINERS (aguarde 2-5 minutos)

```bash
docker compose -f docker-compose.prod.yml up -d --build
```

**⏳ Aguarde... Este comando demora um pouco**

---

## 5️⃣ AGUARDAR CONTAINERS INICIAREM

```bash
sleep 30
```

**Ou verificar manualmente:**

```bash
docker compose -f docker-compose.prod.yml ps
```

**Todos devem estar "Up"**

---

## 6️⃣ LIMPAR CACHE DO LARAVEL

```bash
docker compose -f docker-compose.prod.yml exec backend php artisan config:clear
```

```bash
docker compose -f docker-compose.prod.yml exec backend php artisan cache:clear
```

```bash
docker compose -f docker-compose.prod.yml exec backend php artisan route:clear
```

**Resultado esperado de cada comando:**
```
Configuration cache cleared successfully.
Application cache cleared successfully.
Route cache cleared successfully.
```

---

## 7️⃣ VERIFICAR STATUS FINAL

```bash
docker compose -f docker-compose.prod.yml ps
```

**Todos devem estar com STATUS = "Up"**

---

## 8️⃣ VER LOGS DO BACKEND (opcional)

```bash
docker compose -f docker-compose.prod.yml logs backend --tail=30
```

---

## ✅ TESTAR NO NAVEGADOR

### Teste 1: Login Super Admin
- URL: `https://www.feirafy.com.br/login`
- **✅ Não deve dar erro 500**

### Teste 2: Link Público
- URL: `https://www.feirafy.com.br/painel/loja`
- Campo "Link público" deve mostrar: `https://www.feirafy.com.br/oliveira`

### Teste 3: Página de Equipe
- URL: `https://www.feirafy.com.br/painel/equipe`
- **✅ Deve carregar normalmente**

---

## 🎯 RESUMO DOS COMANDOS (copiar e colar em sequência)

```bash
# 1. Pull
git pull origin main

# 2. Adicionar PUBLIC_URL
sed -i '/^FRONTEND_URL=/a PUBLIC_URL=https://www.feirafy.com.br' .env.production

# 3. Verificar
grep -A 2 "FRONTEND_URL" .env.production

# 4. Down
docker compose -f docker-compose.prod.yml down

# 5. Up (aguarde 2-5 min)
docker compose -f docker-compose.prod.yml up -d --build

# 6. Aguardar
sleep 30

# 7. Limpar cache
docker compose -f docker-compose.prod.yml exec backend php artisan config:clear
docker compose -f docker-compose.prod.yml exec backend php artisan cache:clear
docker compose -f docker-compose.prod.yml exec backend php artisan route:clear

# 8. Verificar status
docker compose -f docker-compose.prod.yml ps
```

---

## 🔍 SE HOUVER PROBLEMAS

```bash
# Ver logs
docker compose -f docker-compose.prod.yml logs backend --tail=50

# Ver logs em tempo real
docker compose -f docker-compose.prod.yml logs -f backend

# Pressione Ctrl+C para sair
```

---

## ✅ PRONTO!

Depois de executar todos os comandos:
1. Teste o login super_admin
2. Verifique o link público em "Minha Loja"
3. Acesse a página de Equipe

**Todos devem funcionar sem erros! 🚀**
