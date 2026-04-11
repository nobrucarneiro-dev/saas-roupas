# ✅ CHECKLIST PRÉ-LANÇAMENTO
# SaaS Brás - Deploy de Produção

**Data:** ___/___/2026  
**Responsável:** _____________

---

## 🎯 SERVIDOR E INFRAESTRUTURA

- [ ] Servidor provisionado (mínimo 4GB RAM, 2 vCPUs)
- [ ] Ubuntu 22.04 LTS ou Debian 12 instalado
- [ ] Docker instalado (versão 24+)
- [ ] Docker Compose instalado (versão 2+)
- [ ] Firewall configurado (portas 22, 80, 443)
- [ ] Swap configurado (recomendado 2GB)
- [ ] Timezone configurado (America/Sao_Paulo)

---

## 🌐 DNS E DOMÍNIOS

- [ ] Domínio registrado e ativo
- [ ] Registro A configurado: `api.seudominio.com` → IP servidor
- [ ] Registro A configurado: `seudominio.com` → IP servidor
- [ ] Registro A configurado: `www.seudominio.com` → IP servidor
- [ ] DNS propagado (verificado com `dig` ou dnschecker.org)
- [ ] TTL reduzido para 300 segundos (5 minutos)

---

## 🔐 SEGURANÇA

- [ ] Senhas fortes geradas (32+ caracteres)
  - [ ] DB_PASSWORD
  - [ ] REDIS_PASSWORD
- [ ] APP_KEY gerado (`php artisan key:generate`)
- [ ] APP_DEBUG=false no .env.production
- [ ] Chaves SSH configuradas (sem senha de root via SSH)
- [ ] Fail2ban instalado (opcional mas recomendado)
- [ ] Usuário deploy criado (não usar root)

---

## 📦 SERVIÇOS EXTERNOS

### Cloudflare R2
- [ ] Conta criada
- [ ] Bucket criado (nome: `saas-bras-production`)
- [ ] Access Key obtida
- [ ] Secret Key obtida
- [ ] Endpoint configurado
- [ ] Domínio customizado configurado (opcional)
- [ ] CORS configurado para aceitar uploads

### Mercado Pago
- [ ] Conta empresarial ativa
- [ ] Aplicação criada no painel
- [ ] Access Token de produção obtido
- [ ] Public Key de produção obtida
- [ ] Webhook Secret gerado
- [ ] Webhook configurado:
  - [ ] URL: `https://api.seudominio.com/api/webhook/mercadopago`
  - [ ] Eventos: `payment.updated`
- [ ] Webhook de assinatura configurado:
  - [ ] URL: `https://api.seudominio.com/api/webhook/mercadopago/subscription`
  - [ ] Eventos: `subscription_preapproval`
- [ ] Pagamento teste realizado (sandbox)

### OpenAI
- [ ] Conta criada
- [ ] Billing configurado
- [ ] Limite de uso definido
- [ ] API Key obtida (sk-proj-...)
- [ ] Teste de geração feito

### Email (SMTP)
- [ ] Conta configurada (Gmail/SendGrid/Mailgun)
- [ ] Senha de aplicação gerada (se Gmail)
- [ ] SMTP_HOST configurado
- [ ] SMTP_PORT configurado
- [ ] Teste de envio realizado

---

## 🚀 DEPLOY INICIAL

- [ ] Código clonado no servidor
- [ ] `.env.production` criado e configurado
- [ ] Scripts de deploy com permissão de execução
- [ ] `./scripts/deploy-initial.sh` executado sem erros
- [ ] Migrations rodaram com sucesso
- [ ] Super admin criado
- [ ] Todos os containers rodando: `docker-compose ps`
- [ ] Health check API: `curl https://api.seudominio.com/health`

---

## 🔒 SSL/TLS

- [ ] Certbot configurado
- [ ] `./scripts/setup-ssl.sh` executado
- [ ] Certificado obtido para `api.seudominio.com`
- [ ] Certificado obtido para `seudominio.com`
- [ ] Certificado obtido para `www.seudominio.com`
- [ ] HTTPS funcionando: `curl -I https://api.seudominio.com`
- [ ] Redirect HTTP → HTTPS funcionando
- [ ] SSL Grade A/A+ (verificado em ssllabs.com)
- [ ] Renovação automática testada

---

## 🧪 TESTES FUNCIONAIS

### Backend (API)
- [ ] Health check: `GET /health` retorna 200
- [ ] Login: `POST /api/auth/login` funciona
- [ ] CORS funcionando (testar do frontend)
- [ ] Rate limiting funcionando
- [ ] Cache Redis funcionando
- [ ] Queue processando jobs
- [ ] Scheduler rodando

### Frontend
- [ ] Homepage carrega: `https://seudominio.com`
- [ ] Login funciona
- [ ] Dashboard carrega após login
- [ ] Assets estáticos carregam (CSS, JS, imagens)
- [ ] Build sem erros: `docker logs saas-bras-nextjs-1`

### Fluxos Completos
- [ ] Cadastro de lojista (convite)
- [ ] Login de lojista
- [ ] Criação de produto
- [ ] Upload de imagem (R2)
- [ ] Criação de pedido
- [ ] Checkout Mercado Pago (plano Plus)
- [ ] Geração de conteúdo IA (plano Plus)
- [ ] Envio de email (esqueci senha)

---

## 📊 MONITORAMENTO

- [ ] Logs funcionando: `docker-compose logs -f`
- [ ] Laravel logs: `backend/storage/logs/laravel.log`
- [ ] Nginx logs: `/var/log/nginx/`
- [ ] Health checks configurados
- [ ] Alertas configurados (Sentry/email - opcional)
- [ ] Uptime monitor configurado (UptimeRobot/Pingdom - opcional)

---

## 💾 BACKUP

- [ ] Script de backup testado: `./scripts/backup.sh`
- [ ] Backup manual criado com sucesso
- [ ] Restore testado: `./scripts/restore.sh`
- [ ] Cron configurado para backup automático
- [ ] Backup remoto configurado (S3/Backblaze - recomendado)
- [ ] Política de retenção definida (30 dias)

---

## ⚡ PERFORMANCE

- [ ] OPcache habilitado (verificar `php -i | grep opcache`)
- [ ] Redis cache funcionando
- [ ] Gzip compressão habilitada (verificar headers)
- [ ] Assets estáticos com cache headers
- [ ] Next.js build otimizado (standalone mode)
- [ ] Tempo de resposta < 500ms para páginas principais
- [ ] Lighthouse Score > 80 (Performance)

---

## 📝 DOCUMENTAÇÃO

- [ ] Credenciais documentadas (em local seguro, ex: 1Password)
- [ ] IPs documentados
- [ ] URLs documentadas
- [ ] Webhooks documentados
- [ ] Runbook de deploy atualizado
- [ ] Contatos de emergência definidos

---

## 🔄 PÓS-DEPLOY

### Imediato (primeiras 24h)
- [ ] Monitorar logs por 1 hora
- [ ] Verificar health checks a cada 15 minutos
- [ ] Teste de carga básico (opcional)
- [ ] Notificar stakeholders do lançamento

### Primeira Semana
- [ ] Monitorar uso de recursos (CPU, RAM, Disco)
- [ ] Verificar filas (se acumulando jobs?)
- [ ] Monitorar erros no Sentry (se configurado)
- [ ] Coletar feedback inicial de usuários

### Primeiro Mês
- [ ] Revisar métricas de performance
- [ ] Otimizar queries lentas
- [ ] Ajustar recursos do servidor se necessário
- [ ] Documentar lições aprendidas

---

## ⚠️ ROLLBACK PLAN

Em caso de problemas críticos:

1. [ ] Ativar modo manutenção: `docker-compose exec laravel php artisan down`
2. [ ] Reverter código: `git checkout previous-version`
3. [ ] Restaurar backup: `./scripts/restore.sh`
4. [ ] Rebuild: `docker-compose build && docker-compose up -d`
5. [ ] Desativar modo manutenção: `docker-compose exec laravel php artisan up`

---

## ✅ APROVAÇÃO FINAL

**Aprovado por:** _____________  
**Data:** ___/___/2026  
**Assinatura:** _____________

---

**Status:** ⬜ Pendente | ⬜ Em Progresso | ⬜ Concluído

**Notas:**
_________________________________________________________________
_________________________________________________________________
_________________________________________________________________
