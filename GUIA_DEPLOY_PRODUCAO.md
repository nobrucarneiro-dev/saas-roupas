# 🚀 GUIA DE DEPLOY PARA PRODUÇÃO
# SaaS Brás - Plataforma Multi-tenant

**Data:** 2026-04-11  
**Versão:** 1.0  

---

## 📋 ÍNDICE

1. [Pré-requisitos](#pré-requisitos)
2. [Preparação do Servidor](#preparação-do-servidor)
3. [Configuração DNS](#configuração-dns)
4. [Deploy Inicial](#deploy-inicial)
5. [Configuração SSL](#configuração-ssl)
6. [Checklist Pré-Lançamento](#checklist-pré-lançamento)
7. [Monitoramento](#monitoramento)
8. [Backup e Restore](#backup-e-restore)
9. [Deploys Futuros](#deploys-futuros)
10. [Troubleshooting](#troubleshooting)

---

## 🎯 PRÉ-REQUISITOS

### Servidor

- **VPS/Cloud:** Digital Ocean, AWS, Hetzner, etc.
- **CPU:** Mínimo 2 vCPUs (recomendado 4 vCPUs)
- **RAM:** Mínimo 4GB (recomendado 8GB)
- **Disco:** Mínimo 40GB SSD
- **OS:** Ubuntu 22.04 LTS ou Debian 12

### Domínios

Você precisará de 2 domínios (ou subdomínios):
- `api.seudominio.com` → Backend Laravel
- `seudominio.com` ou `app.seudominio.com` → Frontend Next.js

### Serviços Externos

- ✅ **Cloudflare R2:** Para storage de imagens
- ✅ **Mercado Pago:** Conta empresarial com credenciais de produção
- ✅ **OpenAI:** Conta com API key
- ✅ **SMTP:** Gmail, SendGrid, Mailgun, etc.

---

## 🖥️ PREPARAÇÃO DO SERVIDOR

### 1. Conectar ao Servidor

```bash
ssh root@seu-servidor-ip
```

### 2. Atualizar Sistema

```bash
apt update && apt upgrade -y
```

### 3. Instalar Docker

```bash
# Instalar Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh

# Instalar Docker Compose
curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
chmod +x /usr/local/bin/docker-compose

# Verificar instalação
docker --version
docker-compose --version
```

### 4. Instalar Git

```bash
apt install git -y
```

### 5. Configurar Firewall

```bash
# UFW (Ubuntu/Debian)
ufw allow 22/tcp   # SSH
ufw allow 80/tcp   # HTTP
ufw allow 443/tcp  # HTTPS
ufw enable
ufw status
```

### 6. Criar Usuário Deploy (Opcional mas Recomendado)

```bash
adduser deploy
usermod -aG docker deploy
usermod -aG sudo deploy

# Copiar chave SSH
mkdir -p /home/deploy/.ssh
cp /root/.ssh/authorized_keys /home/deploy/.ssh/
chown -R deploy:deploy /home/deploy/.ssh
chmod 700 /home/deploy/.ssh
chmod 600 /home/deploy/.ssh/authorized_keys

# Testar
su - deploy
```

---

## 🌐 CONFIGURAÇÃO DNS

Configure os registros DNS no seu provedor:

### Registros A (IPv4)

```
api.seudominio.com    A    SEU_SERVIDOR_IP
seudominio.com        A    SEU_SERVIDOR_IP
www.seudominio.com    A    SEU_SERVIDOR_IP
```

### Verificar Propagação

```bash
# No seu computador local
dig api.seudominio.com +short
dig seudominio.com +short

# Ou use: https://dnschecker.org
```

**⚠️ IMPORTANTE:** Aguarde a propagação DNS (pode levar até 24h, mas geralmente 5-30 minutos).

---

## 🚀 DEPLOY INICIAL

### 1. Clonar Repositório

```bash
cd /home/deploy  # ou /root se não criou usuário
git clone https://github.com/seu-usuario/saas-bras.git
cd saas-bras
```

### 2. Configurar Variáveis de Ambiente

```bash
# Copiar exemplo
cp .env.production.example .env.production

# Editar arquivo
nano .env.production
```

**Configure TODAS as variáveis:**

```bash
# ===== DOMÍNIOS =====
APP_URL=https://api.seudominio.com
FRONTEND_URL=https://seudominio.com
NEXT_PUBLIC_API_URL=https://api.seudominio.com

SANCTUM_STATEFUL_DOMAINS=seudominio.com,www.seudominio.com
SESSION_DOMAIN=.seudominio.com
SESSION_SECURE_COOKIE=true

# ===== SENHAS FORTES =====
DB_PASSWORD=senha_forte_min_32_caracteres_aqui
REDIS_PASSWORD=senha_redis_forte_aqui

# ===== CLOUDFLARE R2 =====
AWS_ACCESS_KEY_ID=sua_key_r2
AWS_SECRET_ACCESS_KEY=sua_secret_r2
AWS_BUCKET=saas-bras-production
AWS_ENDPOINT=https://seu-account-id.r2.cloudflarestorage.com
AWS_URL=https://seu-bucket.seudominio.com

# ===== MERCADO PAGO =====
MP_ACCESS_TOKEN=APP-seu-token-producao
MP_PUBLIC_KEY=APP-sua-public-key-producao
MP_WEBHOOK_SECRET=sua-webhook-secret

# ===== OPENAI =====
OPENAI_API_KEY=sk-proj-seu-token-aqui

# ===== EMAIL =====
MAIL_HOST=smtp.gmail.com
MAIL_USERNAME=seu-email@gmail.com
MAIL_PASSWORD=sua-senha-de-app

# ===== SSL =====
SSL_CERT_EMAIL=seu-email@seudominio.com
SSL_DOMAIN=api.seudominio.com,seudominio.com,www.seudominio.com
```

### 3. Tornar Scripts Executáveis

```bash
chmod +x scripts/*.sh
chmod +x docker/laravel/php-fpm-healthcheck
```

### 4. Executar Deploy Inicial

```bash
./scripts/deploy-initial.sh
```

Este script irá:
- ✅ Criar diretórios necessários
- ✅ Gerar APP_KEY
- ✅ Build das imagens Docker
- ✅ Subir banco de dados
- ✅ Rodar migrations
- ✅ Criar super admin
- ✅ Limpar caches
- ✅ Subir todos os serviços

**Credenciais padrão do super admin:**
- Email: `admin@example.com`
- Senha: `password`

**⚠️ IMPORTANTE:** Altere a senha assim que fizer login!

---

## 🔒 CONFIGURAÇÃO SSL

### 1. Verificar DNS

Antes de configurar SSL, confirme que o DNS está propagado:

```bash
curl -I http://api.seudominio.com
curl -I http://seudominio.com
```

### 2. Executar Script SSL

```bash
./scripts/setup-ssl.sh
```

Escolha:
- **Opção 1 (Staging):** Para testar (não conta no limite da Let's Encrypt)
- **Opção 2 (Produção):** Para certificado real

### 3. Testar SSL

```bash
curl -I https://api.seudominio.com
curl -I https://seudominio.com

# Ou abra no navegador
```

### 4. Teste SSL Score

Acesse: https://www.ssllabs.com/ssltest/

Digite seu domínio e aguarde o teste. Objetivo: **A ou A+**

---

## ✅ CHECKLIST PRÉ-LANÇAMENTO

### Segurança

- [ ] `APP_DEBUG=false` no `.env.production`
- [ ] Senhas fortes (min 32 caracteres) para banco e Redis
- [ ] SSL configurado e funcionando (A/A+ no SSL Labs)
- [ ] Firewall configurado (apenas portas 22, 80, 443)
- [ ] Credenciais do super admin alteradas
- [ ] Chaves de API em ambiente de produção (não usar chaves de teste)

### Backend

- [ ] Migrations rodaram sem erros
- [ ] Super admin criado
- [ ] Endpoint de health funcionando: `curl https://api.seudominio.com/health`
- [ ] Cache configurado (Redis)
- [ ] Queue worker rodando
- [ ] Scheduler rodando
- [ ] Logs funcionando: `docker-compose -f docker-compose.prod.yml logs laravel`

### Frontend

- [ ] Frontend carregando: `https://seudominio.com`
- [ ] Página de login acessível
- [ ] Build do Next.js concluído sem erros
- [ ] Variável `NEXT_PUBLIC_API_URL` correta

### Storage (Cloudflare R2)

- [ ] Bucket criado
- [ ] Credenciais configuradas
- [ ] Testar upload de imagem de produto
- [ ] URL pública funcionando

### Email

- [ ] SMTP configurado
- [ ] Testar envio: `php artisan tinker` → `Mail::raw('Test', fn($m) => $m->to('seu@email.com')->subject('Test'))`
- [ ] Email de esqueci senha funcionando
- [ ] Email de convite funcionando

### Mercado Pago

- [ ] Credenciais de produção configuradas
- [ ] Webhook configurado no painel do MP:
  - URL: `https://api.seudominio.com/api/webhook/mercadopago`
  - Eventos: `payment.updated`, `subscription_preapproval`
- [ ] Testar criação de checkout
- [ ] Testar webhook (use simulador do MP)

### OpenAI

- [ ] API key configurada
- [ ] Testar geração de conteúdo (plano Plus)
- [ ] Verificar limite de uso

### Monitoramento

- [ ] Health checks funcionando
- [ ] Logs sendo escritos
- [ ] Backup automático configurado (cron)

### Performance

- [ ] OPcache habilitado (verificar `php -i | grep opcache`)
- [ ] Redis cache funcionando
- [ ] Compressão Gzip habilitada (verificar headers)
- [ ] Imagens webp funcionando

### Teste de Carga (Opcional)

```bash
# Instalar Apache Bench
apt install apache2-utils -y

# Teste simples
ab -n 1000 -c 10 https://api.seudominio.com/health
```

---

## 📊 MONITORAMENTO

### Logs em Tempo Real

```bash
# Todos os serviços
docker-compose -f docker-compose.prod.yml logs -f

# Apenas Laravel
docker-compose -f docker-compose.prod.yml logs -f laravel

# Apenas Queue
docker-compose -f docker-compose.prod.yml logs -f laravel-queue

# Apenas Nginx
docker-compose -f docker-compose.prod.yml logs -f nginx
```

### Status dos Serviços

```bash
docker-compose -f docker-compose.prod.yml ps
```

### Health Checks

```bash
# API
curl https://api.seudominio.com/health

# Frontend
curl https://seudominio.com

# Banco
docker-compose -f docker-compose.prod.yml exec postgres pg_isready
```

### Uso de Recursos

```bash
# Geral
docker stats

# Específico
docker stats saas-bras-laravel-1
```

### Logs do Laravel

```bash
# Dentro do container
docker-compose -f docker-compose.prod.yml exec laravel tail -f storage/logs/laravel.log

# Ou direto do host
tail -f backend/storage/logs/laravel.log
```

---

## 💾 BACKUP E RESTORE

### Backup Manual

```bash
./scripts/backup.sh
```

Backups são salvos em: `backups/YYYY/MM/backup-YYYYMMDD-HHMMSS.sql.gz`

### Backup Automático (Cron)

```bash
# Editar crontab
crontab -e

# Adicionar (backup diário às 3h da manhã)
0 3 * * * cd /home/deploy/saas-bras && ./scripts/backup.sh >> logs/backup.log 2>&1
```

### Restore

```bash
./scripts/restore.sh
```

Selecione o backup da lista e confirme.

### Backup Remoto (Recomendado)

Configure backup para AWS S3, Backblaze B2, etc:

```bash
# Exemplo com rclone
apt install rclone -y
rclone config  # Configurar remote

# Script de backup remoto
./scripts/backup.sh && \
rclone copy backups/ remote:saas-bras-backups/
```

---

## 🔄 DEPLOYS FUTUROS

Para atualizações após o deploy inicial:

```bash
# 1. Fazer pull do código
git pull origin main

# 2. Executar script de atualização
./scripts/deploy-update.sh
```

O script faz:
- Build das novas imagens
- Modo manutenção ON
- Para workers
- Roda migrations
- Limpa caches
- Reinicia serviços
- Modo manutenção OFF

### Deploy Zero-Downtime (Avançado)

Para zero downtime, use Blue-Green deployment ou Load Balancer com múltiplas instâncias.

---

## 🔧 TROUBLESHOOTING

### 1. Nginx retorna 502 Bad Gateway

**Causa:** Laravel não está respondendo.

```bash
# Verificar se Laravel está rodando
docker-compose -f docker-compose.prod.yml ps laravel

# Ver logs
docker-compose -f docker-compose.prod.yml logs laravel

# Reiniciar
docker-compose -f docker-compose.prod.yml restart laravel
```

### 2. Erro de permissão no storage

```bash
# Dentro do container
docker-compose -f docker-compose.prod.yml exec laravel chmod -R 775 storage bootstrap/cache

# Ou no host
chmod -R 775 backend/storage backend/bootstrap/cache
```

### 3. Migrations falham

```bash
# Ver erro detalhado
docker-compose -f docker-compose.prod.yml run --rm laravel php artisan migrate --force -vvv

# Rollback e tentar novamente
docker-compose -f docker-compose.prod.yml run --rm laravel php artisan migrate:rollback --force
docker-compose -f docker-compose.prod.yml run --rm laravel php artisan migrate --force
```

### 4. Queue não processa jobs

```bash
# Ver status
docker-compose -f docker-compose.prod.yml ps laravel-queue

# Ver logs
docker-compose -f docker-compose.prod.yml logs -f laravel-queue

# Reiniciar
docker-compose -f docker-compose.prod.yml restart laravel-queue
```

### 5. SSL não funciona

```bash
# Ver logs do certbot
docker-compose -f docker-compose.prod.yml logs certbot

# Testar manualmente
docker-compose -f docker-compose.prod.yml run --rm certbot certonly --dry-run \
    --webroot \
    --webroot-path=/var/www/certbot \
    --email seu-email@seudominio.com \
    --agree-tos \
    -d api.seudominio.com

# Verificar DNS
dig api.seudominio.com +short
```

### 6. Frontend não carrega

```bash
# Ver logs
docker-compose -f docker-compose.prod.yml logs nextjs

# Rebuild
docker-compose -f docker-compose.prod.yml build --no-cache nextjs
docker-compose -f docker-compose.prod.yml up -d nextjs
```

### 7. Banco de dados lento

```bash
# Ver conexões ativas
docker-compose -f docker-compose.prod.yml exec postgres psql -U saas_user -d saas_bras_production -c "SELECT count(*) FROM pg_stat_activity;"

# Ver queries lentas
docker-compose -f docker-compose.prod.yml exec postgres psql -U saas_user -d saas_bras_production -c "SELECT query, state, wait_event_type FROM pg_stat_activity WHERE state != 'idle';"
```

---

## 📞 SUPORTE

Se encontrar problemas não cobertos neste guia:

1. Verifique os logs: `docker-compose -f docker-compose.prod.yml logs -f`
2. Verifique a documentação do Laravel: https://laravel.com/docs
3. Verifique a documentação do Next.js: https://nextjs.org/docs

---

## 🎉 DEPLOY CONCLUÍDO!

Parabéns! Sua aplicação está no ar em produção.

**Próximos passos:**
1. Configurar monitoramento (Sentry, DataDog, etc.)
2. Configurar backup automático remoto
3. Adicionar mais testes
4. Otimizar performance
5. Escalar conforme necessário

**Boas vendas! 🚀**
