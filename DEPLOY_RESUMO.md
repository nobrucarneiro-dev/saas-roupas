# 📦 ARQUIVOS DE DEPLOY CRIADOS
# SaaS Brás - Resumo da Configuração de Produção

**Data:** 2026-04-11

---

## ✅ ARQUIVOS CRIADOS

### Docker e Configuração
```
📁 Raiz do Projeto
├── docker-compose.prod.yml              ✨ Compose de produção
├── .env.production.example              ✨ Template de variáveis
│
📁 docker/
├── laravel/
│   ├── Dockerfile.prod                  ✨ Build otimizado Laravel
│   ├── php.prod.ini                     ✨ Configurações PHP
│   └── php-fpm-healthcheck              ✨ Script health check
├── nextjs/
│   └── Dockerfile.prod                  ✨ Build otimizado Next.js
└── nginx/
    └── prod.conf                         ✨ Nginx com SSL
```

### Scripts de Deploy
```
📁 scripts/
├── deploy-initial.sh                    ✨ Deploy inicial completo
├── deploy-update.sh                     ✨ Atualização/redeploy
├── setup-ssl.sh                         ✨ Configuração SSL/Let's Encrypt
├── backup.sh                            ✨ Backup do banco
└── restore.sh                           ✨ Restore do banco
```

### Documentação
```
📁 Raiz do Projeto
├── GUIA_DEPLOY_PRODUCAO.md              ✨ Guia completo (10+ páginas)
├── CHECKLIST_DEPLOY.md                  ✨ Checklist imprimível
├── README.md                            ✨ Atualizado com instruções
└── frontend/
    └── next.config.js                   ✨ Config produção Next.js
```

---

## 🎯 PRINCIPAIS CARACTERÍSTICAS

### Docker Compose Produção
- ✅ Multi-stage builds (Laravel e Next.js)
- ✅ Health checks em todos os serviços
- ✅ Restart automático (unless-stopped)
- ✅ Networks isoladas
- ✅ Volumes persistentes
- ✅ Scheduler e Queue separados
- ✅ Certbot para renovação SSL

### Nginx
- ✅ HTTP → HTTPS redirect
- ✅ SSL/TLS moderno (A+ no SSL Labs)
- ✅ HSTS, CSP, Security headers
- ✅ Gzip compression
- ✅ Cache de assets estáticos
- ✅ Proxy para Next.js
- ✅ FastCGI para Laravel

### PHP/Laravel
- ✅ OPcache otimizado
- ✅ Realpath cache
- ✅ Config/route/view cache
- ✅ Autoloader otimizado
- ✅ Logs estruturados
- ✅ Session segura (HTTPS only)

### Next.js
- ✅ Standalone output
- ✅ Build otimizado
- ✅ Image optimization
- ✅ Compressão
- ✅ Security headers

---

## 🚀 FLUXO DE DEPLOY

### Deploy Inicial (Primeira Vez)

```bash
# 1. Preparar servidor
ssh root@seu-servidor
apt update && apt upgrade -y
curl -fsSL https://get.docker.com | sh

# 2. Clonar projeto
git clone https://github.com/seu-usuario/saas-bras.git
cd saas-bras

# 3. Configurar ambiente
cp .env.production.example .env.production
nano .env.production  # Editar todas as variáveis

# 4. Deploy
chmod +x scripts/*.sh
./scripts/deploy-initial.sh

# 5. SSL
./scripts/setup-ssl.sh

# 6. Verificar
docker-compose -f docker-compose.prod.yml ps
curl https://api.seudominio.com/health
```

### Atualização (Após Mudanças)

```bash
# 1. Pull do código
git pull origin main

# 2. Deploy
./scripts/deploy-update.sh

# 3. Verificar
docker-compose -f docker-compose.prod.yml ps
docker-compose -f docker-compose.prod.yml logs -f
```

---

## 🔐 VARIÁVEIS CRÍTICAS

Configure estas variáveis no `.env.production`:

### Obrigatórias
```bash
APP_KEY=                    # Gerar com: php artisan key:generate
APP_URL=                    # https://api.seudominio.com
FRONTEND_URL=               # https://seudominio.com
DB_PASSWORD=                # Senha forte (32+ chars)
REDIS_PASSWORD=             # Senha forte (32+ chars)
```

### Serviços Externos
```bash
# Cloudflare R2
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_BUCKET=
AWS_ENDPOINT=
AWS_URL=

# Mercado Pago
MP_ACCESS_TOKEN=            # APP-XXX (produção)
MP_PUBLIC_KEY=              # APP-XXX (produção)
MP_WEBHOOK_SECRET=

# OpenAI
OPENAI_API_KEY=             # sk-proj-XXX

# Email
MAIL_HOST=
MAIL_USERNAME=
MAIL_PASSWORD=
```

### SSL
```bash
SSL_CERT_EMAIL=             # Seu email
SSL_DOMAIN=                 # api.seudominio.com,seudominio.com,www.seudominio.com
```

---

## 📊 MONITORAMENTO

### Health Checks

```bash
# API
curl https://api.seudominio.com/health

# Frontend
curl https://seudominio.com

# Containers
docker-compose -f docker-compose.prod.yml ps
```

### Logs

```bash
# Tempo real
docker-compose -f docker-compose.prod.yml logs -f

# Laravel
docker-compose -f docker-compose.prod.yml logs -f laravel

# Nginx
docker-compose -f docker-compose.prod.yml logs -f nginx

# Queue
docker-compose -f docker-compose.prod.yml logs -f laravel-queue
```

### Recursos

```bash
# Uso geral
docker stats

# Disco
df -h

# Memória
free -h
```

---

## 💾 BACKUP E RESTORE

### Backup Manual
```bash
./scripts/backup.sh
```

Backups salvos em: `backups/YYYY/MM/backup-YYYYMMDD-HHMMSS.sql.gz`

### Backup Automático (Cron)
```bash
crontab -e

# Adicionar (backup diário às 3h)
0 3 * * * cd /home/deploy/saas-bras && ./scripts/backup.sh >> logs/backup.log 2>&1
```

### Restore
```bash
./scripts/restore.sh
# Selecionar backup da lista
```

---

## 🔧 TROUBLESHOOTING RÁPIDO

### Nginx 502
```bash
docker-compose -f docker-compose.prod.yml restart laravel
docker-compose -f docker-compose.prod.yml logs laravel
```

### SSL não funciona
```bash
# Verificar DNS
dig api.seudominio.com +short

# Logs certbot
docker-compose -f docker-compose.prod.yml logs certbot

# Tentar novamente
./scripts/setup-ssl.sh
```

### Queue não processa
```bash
docker-compose -f docker-compose.prod.yml restart laravel-queue
docker-compose -f docker-compose.prod.yml logs -f laravel-queue
```

### Limpar tudo e recomeçar
```bash
docker-compose -f docker-compose.prod.yml down -v
./scripts/deploy-initial.sh
```

---

## 📈 OTIMIZAÇÕES IMPLEMENTADAS

### Backend (Laravel)
- ✅ OPcache com validate_timestamps=0
- ✅ Realpath cache 4MB / 600s
- ✅ Config/route/view cache
- ✅ Autoloader classmap-authoritative
- ✅ Redis para cache e sessions
- ✅ Queue em processo separado

### Frontend (Next.js)
- ✅ Standalone output (menor tamanho)
- ✅ SWC Minifier
- ✅ Image optimization
- ✅ Static file caching (1 ano)
- ✅ Gzip compression

### Banco (PostgreSQL)
- ✅ max_connections=200
- ✅ shared_buffers=256MB
- ✅ Índices otimizados
- ✅ Connection pooling

### Nginx
- ✅ Gzip level 6
- ✅ Cache headers em assets
- ✅ FastCGI buffers otimizados
- ✅ HTTP/2 habilitado

---

## 🎯 PRÓXIMOS PASSOS (Pós-Deploy)

### Imediato
1. ✅ Alterar senha do super admin
2. ✅ Configurar webhooks no MP
3. ✅ Testar fluxo completo
4. ✅ Monitorar logs por 1h

### Primeira Semana
1. 📊 Configurar monitoramento (Sentry/DataDog)
2. 📧 Configurar alertas de erro
3. 💾 Verificar backups automáticos
4. 🔍 Monitorar performance

### Primeiro Mês
1. 📈 Analisar métricas
2. ⚡ Otimizar queries lentas
3. 🔄 Ajustar recursos do servidor
4. 📝 Documentar lições aprendidas

---

## 🆘 SUPORTE

### Documentação
- 📖 [GUIA_DEPLOY_PRODUCAO.md](GUIA_DEPLOY_PRODUCAO.md)
- ✅ [CHECKLIST_DEPLOY.md](CHECKLIST_DEPLOY.md)
- 📋 [CONTEXT.md](CONTEXT.md)

### Logs
```bash
# Laravel
tail -f backend/storage/logs/laravel.log

# Nginx
docker-compose -f docker-compose.prod.yml exec nginx tail -f /var/log/nginx/api_error.log

# PostgreSQL
docker-compose -f docker-compose.prod.yml logs postgres
```

### Comandos Úteis
```bash
# Entrar no container
docker-compose -f docker-compose.prod.yml exec laravel bash

# Rodar artisan
docker-compose -f docker-compose.prod.yml exec laravel php artisan <command>

# Ver filas
docker-compose -f docker-compose.prod.yml exec laravel php artisan queue:monitor

# Limpar cache
docker-compose -f docker-compose.prod.yml exec laravel php artisan cache:clear
```

---

## ✅ CHECKLIST FINAL

- [ ] `.env.production` configurado
- [ ] DNS propagado
- [ ] Deploy inicial executado
- [ ] SSL configurado
- [ ] Health checks funcionando
- [ ] Backup testado
- [ ] Senha admin alterada
- [ ] Webhooks MP configurados
- [ ] Monitoramento ativo
- [ ] Documentação atualizada

---

**🎉 SISTEMA PRONTO PARA PRODUÇÃO!**

Todos os arquivos de configuração, scripts e documentação necessários foram criados.

**Próximo passo:** Seguir o [GUIA_DEPLOY_PRODUCAO.md](GUIA_DEPLOY_PRODUCAO.md)

---

**Criado em:** 2026-04-11  
**Versão:** 1.0
