# 🚀 GUIA DE DEPLOY NA VPS - Passo a Passo

## Opção 1: Executar Script Automatizado (RECOMENDADO)

```bash
# 1. SSH na VPS
ssh root@161.35.50.140

# 2. Navegar para o projeto
cd /root/saas-bras

# 3. Baixar o script (se necessário copiar manualmente)
# Ou copiar o conteúdo de DEPLOY_VPS_COMANDOS.sh

# 4. Executar o script
bash DEPLOY_VPS_COMANDOS.sh
```

---

## Opção 2: Comandos Manuais (Passo a Passo)

### 1️⃣ Conectar na VPS
```bash
ssh root@161.35.50.140
```

### 2️⃣ Navegar para o projeto
```bash
cd /root/saas-bras
```

### 3️⃣ Git Pull
```bash
git pull origin main
```

### 4️⃣ Parar containers
```bash
docker compose -f docker-compose.prod.yml down
```

### 5️⃣ Limpar cache Docker (IMPORTANTE!)
```bash
docker system prune -af --volumes
```
⚠️ **Atenção:** Este comando remove TODOS containers, imagens e volumes não utilizados.

### 6️⃣ Rebuild SEM cache
```bash
docker compose -f docker-compose.prod.yml build --no-cache
```
⏱️ Este processo pode levar 5-10 minutos

### 7️⃣ Criar certificados SSL auto-assinados
```bash
mkdir -p docker/nginx/ssl

openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout docker/nginx/ssl/privkey.pem \
  -out docker/nginx/ssl/fullchain.pem \
  -subj "/C=BR/ST=SP/L=SaoPaulo/O=Feirafy/CN=feirafy.com.br"
```

### 8️⃣ Parar nginx do systemd (se existir)
```bash
systemctl stop nginx
systemctl disable nginx
```
Se der erro "unit nginx.service not found", tudo bem - pode ignorar.

### 9️⃣ Iniciar containers
```bash
docker compose -f docker-compose.prod.yml up -d
```

### 🔟 Aguardar containers ficarem healthy
```bash
# Aguardar 60 segundos
sleep 60

# Ver status
docker compose -f docker-compose.prod.yml ps
```

**Resultado esperado:**
```
SERVICE             STATUS
laravel             Up X minutes (healthy)
laravel-queue       Up X minutes (healthy)
nginx               Up X minutes (healthy)
redis               Up X minutes (healthy)
postgres            Up X minutes (healthy)
nextjs              Up X minutes (healthy)
```

---

## ✅ VALIDAÇÃO FINAL

### Teste 1: Redis
```bash
docker compose -f docker-compose.prod.yml exec laravel php artisan tinker --execute="
use Illuminate\Support\Facades\Redis;
Redis::ping();
echo 'Redis: OK' . PHP_EOL;
"
```
✅ Deve retornar: `Redis: OK`

### Teste 2: API
```bash
curl https://api.feirafy.com.br/api/oliveira -k | jq
```
✅ Deve retornar JSON com status 200

### Teste 3: Loja Pública
```bash
curl -I https://feirafy.com.br/oliveira -k
```
✅ Deve retornar: `HTTP/2 200`

### Teste 4: Ver logs em tempo real
```bash
docker compose -f docker-compose.prod.yml logs -f --tail=50
```
Pressione `Ctrl+C` para sair

---

## 🔐 OBTER CERTIFICADO SSL VÁLIDO (Let's Encrypt)

**Quando estiver pronto para produção real:**

### Passo 1: Obter certificado
```bash
docker compose -f docker-compose.prod.yml run --rm certbot certonly \
  --webroot --webroot-path=/var/www/certbot \
  --email bruno.carneiro977@gmail.com \
  --agree-tos --no-eff-email \
  -d feirafy.com.br -d www.feirafy.com.br -d api.feirafy.com.br
```

### Passo 2: Editar docker/nginx/prod.conf

Trocar TODAS as ocorrências de:
```nginx
ssl_certificate /etc/nginx/ssl/fullchain.pem;
ssl_certificate_key /etc/nginx/ssl/privkey.pem;
```

Por:
```nginx
ssl_certificate /etc/letsencrypt/live/feirafy.com.br/fullchain.pem;
ssl_certificate_key /etc/letsencrypt/live/feirafy.com.br/privkey.pem;
```

### Passo 3: Reiniciar nginx
```bash
docker compose -f docker-compose.prod.yml restart nginx

# Verificar logs
docker compose -f docker-compose.prod.yml logs nginx --tail=20
```

### Passo 4: Testar certificado válido
```bash
# SEM o -k agora (sem skip verify SSL)
curl -I https://feirafy.com.br/oliveira
```

✅ Deve funcionar sem aviso de certificado!

---

## 🔍 TROUBLESHOOTING

### Container restarting constantemente
```bash
# Ver logs do container problemático
docker compose -f docker-compose.prod.yml logs [nome-servico] --tail=50

# Exemplos:
docker compose -f docker-compose.prod.yml logs laravel-queue --tail=50
docker compose -f docker-compose.prod.yml logs nginx --tail=50
```

### Redis authentication error
```bash
# Verificar se Redis está aceitando senha
docker compose -f docker-compose.prod.yml exec redis redis-cli -a "ch9Fiyhr0mAZ04087dKUz3r9x6DkssHR" ping
```
✅ Deve retornar: `PONG`

### Nginx não inicia
```bash
# Verificar configuração do nginx
docker compose -f docker-compose.prod.yml exec nginx nginx -t

# Ver se porta 80/443 estão livres
ss -tlnp | grep -E ':(80|443)'
```

### Rebuild de um serviço específico
```bash
# Rebuildar apenas um serviço
docker compose -f docker-compose.prod.yml build --no-cache [servico]
docker compose -f docker-compose.prod.yml up -d --force-recreate [servico]

# Exemplo para laravel-queue:
docker compose -f docker-compose.prod.yml build --no-cache laravel-queue
docker compose -f docker-compose.prod.yml up -d --force-recreate laravel-queue
```

---

## 📊 COMANDOS ÚTEIS

```bash
# Ver status de todos os containers
docker compose -f docker-compose.prod.yml ps

# Ver logs de todos os serviços
docker compose -f docker-compose.prod.yml logs -f

# Ver logs de um serviço específico
docker compose -f docker-compose.prod.yml logs -f [servico]

# Reiniciar um serviço
docker compose -f docker-compose.prod.yml restart [servico]

# Entrar em um container
docker compose -f docker-compose.prod.yml exec [servico] sh

# Ver uso de recursos
docker stats

# Limpar tudo (cuidado!)
docker compose -f docker-compose.prod.yml down -v
docker system prune -af --volumes
```

---

## ⚡ RESUMO RÁPIDO

```bash
# NA VPS
cd /root/saas-bras
git pull origin main
docker compose -f docker-compose.prod.yml down
docker system prune -af --volumes
docker compose -f docker-compose.prod.yml build --no-cache
mkdir -p docker/nginx/ssl
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout docker/nginx/ssl/privkey.pem \
  -out docker/nginx/ssl/fullchain.pem \
  -subj "/C=BR/ST=SP/L=SaoPaulo/O=Feirafy/CN=feirafy.com.br"
systemctl stop nginx 2>/dev/null || true
docker compose -f docker-compose.prod.yml up -d
sleep 60
docker compose -f docker-compose.prod.yml ps
```

---

**Última atualização:** 2026-04-18
