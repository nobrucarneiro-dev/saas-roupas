# 🚀 Feirafy - Plataforma Multi-tenant para Lojistas

[![Laravel](https://img.shields.io/badge/Laravel-11-FF2D20?logo=laravel)](https://laravel.com)
[![Next.js](https://img.shields.io/badge/Next.js-14-000000?logo=next.js)](https://nextjs.org)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?logo=postgresql)](https://postgresql.org)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?logo=docker)](https://docker.com)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

A Feira da Madrugada agora online! Plataforma SaaS multi-tenant completa para lojistas gerenciarem seus produtos, pedidos e vendas online com checkout via Mercado Pago e geração de conteúdo com IA.

---

## 📋 Índice

- [Sobre](#sobre)
- [Funcionalidades](#funcionalidades)
- [Tecnologias](#tecnologias)
- [Requisitos](#requisitos)
- [Instalação](#instalação)
- [Deploy](#deploy)
- [Documentação](#documentação)
- [Testes](#testes)
- [Contribuindo](#contribuindo)
- [Licença](#licença)

---

## 🎯 Sobre

O **Feirafy** é uma plataforma completa que permite lojistas criarem suas lojas online de forma rápida e profissional, com recursos avançados de checkout integrado ao Mercado Pago e geração automática de conteúdo de marketing usando IA.

**A Feira da Madrugada agora online** - Trazendo modernidade e tecnologia para o comércio tradicional.

### Principais Diferenciais

- 🏢 **Multi-tenant:** Isolamento completo entre lojistas
- 💳 **Checkout Integrado:** Mercado Pago (Plano Plus)
- 🤖 **IA para Marketing:** OpenAI para gerar posts e anúncios
- 📱 **WhatsApp Direct:** Link direto para vendas via WhatsApp (Plano Basic)
- 🎨 **Visual Moderno:** Interface profissional e responsiva
- ☁️ **Cloudflare R2:** Storage otimizado para imagens

---

## ✨ Funcionalidades

### Plano Basic (Gratuito)
- ✅ Catálogo de até 50 produtos
- ✅ Pedidos ilimitados
- ✅ Loja pública com slug personalizado
- ✅ Link direto WhatsApp por produto
- ✅ Dashboard com métricas básicas
- ✅ Gerenciamento de equipe

### Plano Plus (R$ 49,90/mês)
- ✅ **Tudo do Basic +**
- ✅ Produtos ilimitados
- ✅ Checkout integrado Mercado Pago
- ✅ Geração de conteúdo com IA (100/mês)
  - Posts para Instagram
  - Stories
  - Anúncios Meta Ads
- ✅ 4 tons de voz (divertido, profissional, urgente, informativo)
- ✅ Domínio customizado (futuro)

---

## 🛠️ Tecnologias

### Backend
- **Laravel 11** (PHP 8.3)
- **PostgreSQL 16**
- **Redis 7** (Cache e Filas)
- **Laravel Sanctum** (Autenticação SPA)
- **Mercado Pago SDK**
- **OpenAI API**

### Frontend
- **Next.js 14** (App Router)
- **TypeScript**
- **Tailwind CSS**
- **React Hook Form**

### Infraestrutura
- **Docker & Docker Compose**
- **Nginx** (Reverse Proxy)
- **Cloudflare R2** (Storage)
- **Let's Encrypt** (SSL)

---

## 📦 Requisitos

### Desenvolvimento
- Docker 24+ e Docker Compose 2+
- Node.js 20+ (para desenvolvimento local do frontend)
- Git

### Produção
- VPS/Cloud com mínimo 4GB RAM e 2 vCPUs
- Ubuntu 22.04 LTS ou Debian 12
- Domínio configurado

---

## 🚀 Instalação

### Desenvolvimento Local

```bash
# 1. Clonar repositório
git clone https://github.com/seu-usuario/feirafy.git
cd feirafy

# 2. Copiar variáveis de ambiente
cp .env.example .env

# 3. Subir containers
docker-compose -f docker-compose.dev.yml up -d

# 4. Instalar dependências do Laravel
docker exec saas-roupas-laravel-1 composer install

# 5. Gerar chave da aplicação
docker exec saas-roupas-laravel-1 php artisan key:generate

# 6. Rodar migrations
docker exec saas-roupas-laravel-1 php artisan migrate

# 7. Criar super admin
docker exec saas-roupas-laravel-1 php artisan db:seed --class=SuperAdminSeeder

# 8. Acessar
# Backend: http://localhost:8000
# Frontend: http://localhost:3000
```

**Credenciais padrão:**
- Email: `admin@example.com`
- Senha: `password`

---

## 🌐 Deploy para Produção

Consulte o **[GUIA_DEPLOY_PRODUCAO.md](GUIA_DEPLOY_PRODUCAO.md)** para instruções completas.

### Resumo Rápido

```bash
# 1. Configurar servidor (Ubuntu 22.04)
apt update && apt upgrade -y
curl -fsSL https://get.docker.com | sh

# 2. Clonar e configurar
git clone https://github.com/seu-usuario/feirafy.git
cd feirafy
cp .env.production.example .env.production
nano .env.production  # Editar variáveis

# 3. Deploy inicial
chmod +x scripts/*.sh
./scripts/deploy-initial.sh

# 4. Configurar SSL
./scripts/setup-ssl.sh

# 5. Verificar
curl https://api.seudominio.com/health
```

**Checklist completo:** [CHECKLIST_DEPLOY.md](CHECKLIST_DEPLOY.md)

---

## 📚 Documentação

| Documento | Descrição |
|-----------|-----------|
| [CONTEXT.md](CONTEXT.md) | Arquitetura completa do sistema |
| [CONTEXT-MINI.md](CONTEXT-MINI.md) | Resumo rápido para consultas |
| [PLANO_ACAO.md](PLANO_ACAO.md) | Roadmap de desenvolvimento |
| [GUIA_DEPLOY_PRODUCAO.md](GUIA_DEPLOY_PRODUCAO.md) | Guia completo de deploy |
| [CHECKLIST_DEPLOY.md](CHECKLIST_DEPLOY.md) | Checklist pré-lançamento |
| [RESUMO_FASE_4.md](RESUMO_FASE_4.md) | Testes implementados |

---

## 🧪 Testes

### Rodar Testes

```bash
# Todos os testes
docker exec saas-roupas-laravel-1 php artisan test

# Apenas feature tests
docker exec saas-roupas-laravel-1 php artisan test --testsuite=Feature

# Teste específico
docker exec saas-roupas-laravel-1 php artisan test --filter CheckoutTest

# Ou use o script
./backend/run-tests.sh
```

### Cobertura

- ✅ 27 testes feature
- ✅ 98 assertions
- ✅ Cobertura: Checkout, Webhooks, Assinatura, IA

---

## 🔧 Scripts Úteis

```bash
# Deploy inicial
./scripts/deploy-initial.sh

# Atualização
./scripts/deploy-update.sh

# Backup
./scripts/backup.sh

# Restore
./scripts/restore.sh

# SSL
./scripts/setup-ssl.sh

# Testes
./backend/run-tests.sh
```

---

## 📊 Status do Projeto

| Fase | Status | Completude |
|------|--------|------------|
| FASE 1 — Correções urgentes | ✅ | 100% |
| FASE 2 — Checkout completo | ✅ | 100% |
| FASE 3 — Assinatura lojista | ✅ | 100% |
| FASE 4 — Testes | ✅ | 100% |
| FASE 5 — Diferenciais | ⏭️ | 0% |

**Sistema pronto para produção! 🎉**

---

## 🤝 Contribuindo

Contribuições são bem-vindas! Por favor:

1. Fork o projeto
2. Crie uma branch: `git checkout -b feature/nova-funcionalidade`
3. Commit suas mudanças: `git commit -m 'Adiciona nova funcionalidade'`
4. Push para a branch: `git push origin feature/nova-funcionalidade`
5. Abra um Pull Request

---

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

---

## 👥 Autores

- **Seu Nome** - *Desenvolvimento inicial*

---

## 📞 Suporte

- 📧 Email: suporte@seudominio.com
- 💬 WhatsApp: (11) 99999-9999
- 🌐 Site: https://seudominio.com

---

## ⭐ Agradecimentos

- Laravel Community
- Next.js Team
- Mercado Pago
- OpenAI
- Cloudflare

---

**Made with ❤️ for sellers everywhere - A Feira da Madrugada agora online**
