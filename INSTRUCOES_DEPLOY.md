# 🚀 EXECUTAR CORREÇÕES NO SERVIDOR

## ✅ Correções Implementadas

1. **AdminController** - Removido construtor com middleware (causa do erro 500)
2. **Link público** - Adicionado campo `public_link` no TenantResource com domínio correto
3. **Variável PUBLIC_URL** - Será adicionada no .env do servidor

---

## 📋 OPÇÃO 1: Executar Script Automatizado (RECOMENDADO)

### Passo 1: Conectar no servidor
```bash
ssh root@161.35.50.140
# Senha: nobru@2026!Develop
```

### Passo 2: Baixar e executar o script
```bash
cd /root/saas-bras

# Pull do script
git pull origin main

# Executar
bash APLICAR_CORRECOES.sh
```

O script vai:
- ✅ Fazer pull das alterações
- ✅ Adicionar PUBLIC_URL ao .env
- ✅ Rebuild dos containers
- ✅ Limpar cache do Laravel

---

## 📋 OPÇÃO 2: Comandos Manuais (se o script não funcionar)

```bash
# 1. Conectar
ssh root@161.35.50.140

# 2. Pull das alterações
cd /root/saas-bras
git pull origin main

# 3. Adicionar PUBLIC_URL ao .env
cd /var/www
nano .env

# Adicionar esta linha após FRONTEND_URL:
# PUBLIC_URL=https://feirafy.com.br

# Salvar: Ctrl+O, Enter, Ctrl+X

# 4. Rebuild containers
cd /root/saas-bras
docker compose -f docker-compose.prod.yml down
docker compose -f docker-compose.prod.yml up -d --build

# 5. Aguardar 30 segundos
sleep 30

# 6. Limpar cache
docker compose -f docker-compose.prod.yml exec backend php artisan config:clear
docker compose -f docker-compose.prod.yml exec backend php artisan cache:clear
docker compose -f docker-compose.prod.yml exec backend php artisan route:clear

# 7. Verificar status
docker compose -f docker-compose.prod.yml ps
```

---

## 🧪 TESTAR AS CORREÇÕES

### 1. Login como super_admin
```
URL: https://feirafy.com.br/login
Email: admin@saasbras.com
Senha: (sua senha de super_admin)
```
**Resultado esperado:** Login bem-sucedido sem erro 500

### 2. Verificar link público
```
URL: https://feirafy.com.br/painel/loja
```
**Resultado esperado:** "Link público" deve mostrar `https://feirafy.com.br/oliveira`

### 3. Página de Equipe
```
URL: https://feirafy.com.br/painel/equipe
```
**Resultado esperado:** Página carrega sem erros

---

## 🖼️ SOBRE AS IMAGENS DOS PRODUTOS

As imagens dos produtos aparecem quebradas porque precisam da URL pública do Cloudflare R2.

### Verificar configuração atual:
```bash
ssh root@161.35.50.140
cd /var/www
grep AWS_URL .env
```

### Se AWS_URL estiver vazio:
1. Acesse o Cloudflare Dashboard
2. R2 → Seu bucket → Settings
3. Copie a "Public R2.dev subdomain URL"
4. Adicione no .env:
   ```bash
   AWS_URL=https://pub-XXXXXXXXXXXXX.r2.dev
   ```

### Depois de adicionar AWS_URL:
```bash
cd /root/saas-bras
docker compose -f docker-compose.prod.yml exec backend php artisan config:clear
docker compose -f docker-compose.prod.yml restart backend
```

### Re-upload das imagens:
As imagens antigas precisarão ser enviadas novamente pelo painel, pois as URLs antigas podem estar incorretas.

---

## 🔍 VERIFICAR LOGS (se houver problemas)

```bash
# Ver logs do backend
docker compose -f docker-compose.prod.yml logs -f backend

# Ver últimas 100 linhas
docker compose -f docker-compose.prod.yml logs backend --tail=100

# Ver logs de todos os containers
docker compose -f docker-compose.prod.yml logs -f

# Pressione Ctrl+C para sair
```

---

## 📊 VERIFICAR BANCO DE DADOS

```bash
# Conectar no PostgreSQL
docker compose -f docker-compose.prod.yml exec postgres psql -U postgres -d saas_bras

# Ver produtos com imagens
SELECT id, name, images FROM products LIMIT 5;

# Ver tenants
SELECT id, name, slug FROM tenants;

# Sair
\q
```

---

## ✅ CHECKLIST FINAL

- [ ] Pull das alterações feito
- [ ] PUBLIC_URL adicionada ao .env
- [ ] Containers reconstruídos
- [ ] Cache limpo
- [ ] Login super_admin funcionando
- [ ] Link público correto na página "Minha Loja"
- [ ] Página de Equipe carregando
- [ ] AWS_URL configurada (para imagens)

---

## 🆘 PROBLEMAS?

Se ainda houver erros, envie:

```bash
# Logs do backend
docker compose -f docker-compose.prod.yml logs backend --tail=100 > /tmp/logs.txt
cat /tmp/logs.txt

# Configuração atual
cd /var/www
grep -E "(APP_URL|FRONTEND_URL|PUBLIC_URL|AWS_URL)" .env
```
