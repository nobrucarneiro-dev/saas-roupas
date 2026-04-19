# Correções no .env.production da VPS

## Problemas encontrados:

1. ❌ `FRONTEND_URL` com `www` (deveria ser sem www)
2. ❌ `NEXT_PUBLIC_APP_URL` com `www` (deveria ser sem www)
3. ❌ `MAIL_FROM_ADDRESS` ainda com `seudominio.com`
4. ❌ `ASSET_URL` duplicado com valor errado
5. ❌ `SSL_CERT_EMAIL` ainda com placeholder

---

## Execute na VPS:

```bash
# Fazer backup primeiro
cd /home/deploy/saas-bras-dev
cp .env.production .env.production.backup-$(date +%Y%m%d-%H%M%S)

# Editar o arquivo
nano .env.production
```

### Alterar estas linhas:

```bash
# DE:
FRONTEND_URL=https://www.feirafy.com.br
NEXT_PUBLIC_APP_URL=https://www.feirafy.com.br

# PARA:
FRONTEND_URL=https://feirafy.com.br
NEXT_PUBLIC_APP_URL=https://feirafy.com.br
```

```bash
# DE:
MAIL_FROM_ADDRESS=noreply@seudominio.com

# PARA:
MAIL_FROM_ADDRESS=noreply@feirafy.com.br
```

```bash
# REMOVER esta linha duplicada:
ASSET_URL=https://api.seudominio.com

# (Manter apenas a que já existe: ASSET_URL=https://api.feirafy.com.br)
```

```bash
# DE:
SSL_CERT_EMAIL=seu-email@seudominio.com

# PARA:
SSL_CERT_EMAIL=bruno.carneiro977@gmail.com
```

---

## Ou use o comando sed para corrigir automaticamente:

```bash
cd /home/deploy/saas-bras-dev

# Fazer backup
cp .env.production .env.production.backup-$(date +%Y%m%d-%H%M%S)

# Corrigir FRONTEND_URL
sed -i 's|FRONTEND_URL=https://www.feirafy.com.br|FRONTEND_URL=https://feirafy.com.br|g' .env.production

# Corrigir NEXT_PUBLIC_APP_URL
sed -i 's|NEXT_PUBLIC_APP_URL=https://www.feirafy.com.br|NEXT_PUBLIC_APP_URL=https://feirafy.com.br|g' .env.production

# Corrigir MAIL_FROM_ADDRESS
sed -i 's|MAIL_FROM_ADDRESS=noreply@seudominio.com|MAIL_FROM_ADDRESS=noreply@feirafy.com.br|g' .env.production

# Remover linha duplicada do ASSET_URL com seudominio
sed -i '/ASSET_URL=https:\/\/api\.seudominio\.com/d' .env.production

# Corrigir SSL_CERT_EMAIL
sed -i 's|SSL_CERT_EMAIL=seu-email@seudominio.com|SSL_CERT_EMAIL=bruno.carneiro977@gmail.com|g' .env.production

# Verificar o resultado
echo "=== Verificando correções ==="
grep -E "(FRONTEND_URL|NEXT_PUBLIC_APP_URL|MAIL_FROM_ADDRESS|SSL_CERT_EMAIL)" .env.production
grep -c "ASSET_URL" .env.production
```

---

## Após corrigir, você DEVE rebuildar o Next.js novamente:

```bash
cd /home/deploy/saas-bras-dev

# Rebuild do Next.js (necessário para injetar as variáveis corretas)
docker compose -f docker-compose.prod.yml up -d --build nextjs

# Restart do Laravel (para carregar novas configs)
docker compose -f docker-compose.prod.yml restart laravel laravel-queue

# Limpar cache
docker compose -f docker-compose.prod.yml exec laravel php artisan config:cache
docker compose -f docker-compose.prod.yml exec laravel php artisan route:cache
```

---

## Verificar se as variáveis estão corretas:

```bash
# No container do Next.js
docker compose -f docker-compose.prod.yml exec nextjs printenv | grep NEXT_PUBLIC

# Deve mostrar:
# NEXT_PUBLIC_API_URL=https://api.feirafy.com.br
# NEXT_PUBLIC_APP_URL=https://feirafy.com.br (SEM www)
```

---

## Por que isso é importante?

1. **`FRONTEND_URL` e `NEXT_PUBLIC_APP_URL` sem www:** 
   - O link público da loja será `feirafy.com.br/{slug}` (sem www)
   - Consistência com o restante da aplicação

2. **`MAIL_FROM_ADDRESS`:**
   - E-mails não serão mais enviados de "seudominio.com"

3. **`ASSET_URL` duplicado:**
   - Pode causar conflito e apontar para domínio errado

4. **`SSL_CERT_EMAIL`:**
   - E-mail correto para notificações de renovação de certificado SSL
