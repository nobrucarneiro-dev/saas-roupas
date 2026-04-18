# 🔧 COMANDOS MANUAIS - PASSO A PASSO

Execute cada bloco de comandos na ordem. Aguarde cada comando finalizar antes de executar o próximo.

---

## 1️⃣ CONECTAR NO SERVIDOR

```bash
ssh root@161.35.50.140
```

**Senha:** `nobru@2026!Develop`

---

## 2️⃣ FAZER PULL DAS ALTERAÇÕES

```bash
cd /root/saas-bras
git pull origin main
```

**Resultado esperado:**
```
From https://github.com/bcarneiro977/saas-bras-dev
 * branch            main       -> FETCH_HEAD
Updating 94ba724..7cf615b
Fast-forward
...
```

---

## 3️⃣ ADICIONAR VARIÁVEL PUBLIC_URL NO .ENV

```bash
cd /var/www
```

### Opção A: Adicionar automaticamente com sed
```bash
sed -i '/^FRONTEND_URL=/a PUBLIC_URL=https://feirafy.com.br' .env
```

### Opção B: Editar manualmente
```bash
nano .env
```

**No editor nano:**
1. Procure a linha `FRONTEND_URL=https://feirafy.com.br`
2. Logo abaixo dela, adicione:
   ```
   PUBLIC_URL=https://feirafy.com.br
   ```
3. Salvar: `Ctrl+O`, `Enter`
4. Sair: `Ctrl+X`

### Verificar se foi adicionado corretamente:
```bash
grep PUBLIC_URL .env
```

**Resultado esperado:**
```
PUBLIC_URL=https://feirafy.com.br
```

---

## 4️⃣ PARAR OS CONTAINERS

```bash
cd /root/saas-bras
docker compose -f docker-compose.prod.yml down
```

**Resultado esperado:**
```
[+] Running 4/4
 ✔ Container saas-bras-frontend-1  Removed
 ✔ Container saas-bras-backend-1   Removed
 ✔ Container saas-bras-postgres-1  Removed
 ✔ Container saas-bras-redis-1     Removed
```

---

## 5️⃣ RECONSTRUIR E INICIAR CONTAINERS

```bash
docker compose -f docker-compose.prod.yml up -d --build
```

**⏳ Este comando pode levar 2-5 minutos**

**Resultado esperado:**
```
[+] Building 123.4s
[+] Running 4/4
 ✔ Container saas-bras-postgres-1  Started
 ✔ Container saas-bras-redis-1     Started
 ✔ Container saas-bras-backend-1   Started
 ✔ Container saas-bras-frontend-1  Started
```

---

## 6️⃣ AGUARDAR CONTAINERS INICIAREM

```bash
sleep 30
```

**Ou verificar manualmente:**
```bash
docker compose -f docker-compose.prod.yml ps
```

**Resultado esperado (todos com status "Up"):**
```
NAME                       STATUS
saas-bras-backend-1        Up (healthy)
saas-bras-frontend-1       Up
saas-bras-postgres-1       Up
saas-bras-redis-1          Up
```

---

## 7️⃣ LIMPAR CACHE DO LARAVEL

```bash
docker compose -f docker-compose.prod.yml exec backend php artisan config:clear
```

**Resultado esperado:**
```
Configuration cache cleared successfully.
```

```bash
docker compose -f docker-compose.prod.yml exec backend php artisan cache:clear
```

**Resultado esperado:**
```
Application cache cleared successfully.
```

```bash
docker compose -f docker-compose.prod.yml exec backend php artisan route:clear
```

**Resultado esperado:**
```
Route cache cleared successfully.
```

---

## 8️⃣ VERIFICAR STATUS FINAL

```bash
docker compose -f docker-compose.prod.yml ps
```

**Todos devem estar "Up"**

---

## 9️⃣ TESTAR NO NAVEGADOR

### Teste 1: Login como Super Admin
1. Acesse: `https://feirafy.com.br/login`
2. Faça login com super_admin
3. **✅ Não deve dar erro 500**

### Teste 2: Verificar Link Público
1. Acesse: `https://feirafy.com.br/painel/loja`
2. Veja o campo "Link público"
3. **✅ Deve mostrar: `https://feirafy.com.br/oliveira`**

### Teste 3: Página de Equipe
1. Acesse: `https://feirafy.com.br/painel/equipe`
2. **✅ Deve carregar a lista de membros**

---

## 🔍 VERIFICAR LOGS (Se houver problemas)

```bash
docker compose -f docker-compose.prod.yml logs backend --tail=50
```

Para ver logs em tempo real:
```bash
docker compose -f docker-compose.prod.yml logs -f backend
```

**Pressione `Ctrl+C` para sair**

---

## 📊 VERIFICAR BANCO DE DADOS (Opcional)

```bash
docker compose -f docker-compose.prod.yml exec postgres psql -U postgres -d saas_bras
```

Dentro do PostgreSQL:
```sql
-- Ver tenants
SELECT id, name, slug, active FROM tenants;

-- Ver produtos com imagens
SELECT id, name, images FROM products LIMIT 5;

-- Sair
\q
```

---

## 🖼️ CONFIGURAR IMAGENS (Problema 4)

Se as imagens dos produtos não aparecerem, configure o AWS_URL:

```bash
cd /var/www
nano .env
```

**Adicione ou modifique a linha:**
```
AWS_URL=https://pub-XXXXXXXXXXXXX.r2.dev
```

**Para obter essa URL:**
1. Acesse: https://dash.cloudflare.com/
2. R2 → Seu bucket (`saas-bras-storage`)
3. Settings → Public R2.dev subdomain
4. Copie a URL (exemplo: `https://pub-abc123.r2.dev`)

**Depois de adicionar:**
```bash
cd /root/saas-bras
docker compose -f docker-compose.prod.yml exec backend php artisan config:clear
docker compose -f docker-compose.prod.yml restart backend
```

---

## ✅ CHECKLIST FINAL

- [ ] Pull feito com sucesso
- [ ] PUBLIC_URL adicionada ao .env
- [ ] Containers reconstruídos
- [ ] Cache limpo
- [ ] Login super_admin funcionando
- [ ] Link público correto (https://feirafy.com.br/oliveira)
- [ ] Página de Equipe carregando
- [ ] (Opcional) AWS_URL configurada para imagens

---

## 🆘 PROBLEMAS?

### Erro: "Cannot connect to Docker daemon"
```bash
systemctl start docker
```

### Container não inicia
```bash
docker compose -f docker-compose.prod.yml logs backend
```

### Frontend não carrega
```bash
docker compose -f docker-compose.prod.yml logs frontend
```

### Erro 502 Bad Gateway
Aguarde mais tempo (containers ainda inicializando):
```bash
docker compose -f docker-compose.prod.yml ps
```

---

## 📝 NOTAS IMPORTANTES

1. **PUBLIC_URL** foi adicionada para corrigir o link público na página "Minha Loja"
2. **AdminController** foi corrigido para não usar middleware no construtor (Laravel 11+)
3. **Imagens** precisam do AWS_URL configurado (separadamente)
4. Após qualquer mudança no .env, sempre limpe o cache: `php artisan config:clear`

---

## 🔚 ENCERRAR SESSÃO SSH

```bash
exit
```
