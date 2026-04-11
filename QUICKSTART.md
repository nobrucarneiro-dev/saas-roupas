# ⚡ QUICKSTART - Teste Local em 5 Minutos
# SaaS Brás

**Para testar o sistema localmente antes do deploy em produção.**

---

## 🎯 Pré-requisitos

- ✅ Docker e Docker Compose instalados
- ✅ Git instalado
- ✅ 5 minutos de tempo

---

## 🚀 Passos

### 1. Clone o Repositório

```bash
git clone https://github.com/seu-usuario/saas-bras.git
cd saas-bras
```

### 2. Suba os Containers

```bash
docker-compose -f docker-compose.dev.yml up -d
```

**Aguarde ~2 minutos** para as imagens serem baixadas e os containers iniciarem.

### 3. Instale Dependências

```bash
# Laravel
docker exec saas-roupas-laravel-1 composer install

# Next.js (se ainda não instalado)
cd frontend && npm install && cd ..
```

### 4. Configure Ambiente

```bash
# Gerar chave
docker exec saas-roupas-laravel-1 php artisan key:generate

# Rodar migrations
docker exec saas-roupas-laravel-1 php artisan migrate

# Criar super admin
docker exec saas-roupas-laravel-1 php artisan db:seed --class=SuperAdminSeeder
```

### 5. Acesse o Sistema

**Backend API:**
```
http://localhost:8000/api
```

**Frontend:**
```
http://localhost:3000
```

**Credenciais:**
- Email: `admin@example.com`
- Senha: `password`

---

## 🧪 Teste Rápido

### 1. Testar API

```bash
# Health check
curl http://localhost:8000/health

# Login
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"password"}'
```

### 2. Testar Frontend

Abra o navegador em: http://localhost:3000

1. Faça login
2. Crie um tenant (lojista)
3. Adicione um produto
4. Visualize a loja pública

---

## 📦 Estrutura Rápida

```
saas-bras/
├── backend/          # Laravel API
├── frontend/         # Next.js
├── docker/           # Dockerfiles e configs
├── scripts/          # Scripts de deploy
└── docs/             # Documentação
```

---

## 🛠️ Comandos Úteis

### Ver Logs

```bash
# Todos os serviços
docker-compose -f docker-compose.dev.yml logs -f

# Apenas Laravel
docker-compose -f docker-compose.dev.yml logs -f laravel
```

### Entrar no Container

```bash
# Laravel
docker exec -it saas-roupas-laravel-1 bash

# PostgreSQL
docker exec -it saas-roupas-postgres-1 psql -U postgres -d saas_bras
```

### Rodar Testes

```bash
docker exec saas-roupas-laravel-1 php artisan test
```

### Limpar Tudo

```bash
docker-compose -f docker-compose.dev.yml down -v
```

---

## 🎯 Próximos Passos

Agora que o sistema está funcionando localmente, você pode:

1. **Explorar o código** em `backend/` e `frontend/`
2. **Ler a documentação completa** em [CONTEXT.md](CONTEXT.md)
3. **Preparar deploy** seguindo [GUIA_DEPLOY_PRODUCAO.md](GUIA_DEPLOY_PRODUCAO.md)
4. **Rodar todos os testes** com `./backend/run-tests.sh`

---

## 🆘 Problemas?

### Porta já em uso

Se a porta 3000, 8000 ou 5432 já estiver em uso:

```bash
# Matar processos na porta (exemplo 3000)
lsof -ti:3000 | xargs kill -9

# Ou alterar a porta no docker-compose.dev.yml
```

### Erro de permissão

```bash
chmod -R 775 backend/storage backend/bootstrap/cache
```

### Banco não conecta

```bash
# Verificar se o Postgres está rodando
docker-compose -f docker-compose.dev.yml ps postgres

# Recriar se necessário
docker-compose -f docker-compose.dev.yml up -d --force-recreate postgres
```

---

**🎉 Pronto! Sistema rodando localmente.**

Para mais informações, consulte a documentação completa.
