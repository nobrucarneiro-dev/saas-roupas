# 🚀 SUBIR PROJETO PARA GITHUB
# Guia Completo

## 🔒 ANTES DE COMEÇAR - CHECKLIST DE SEGURANÇA

**CRÍTICO:** Verifique se não há arquivos sensíveis:

```bash
# No diretório do projeto
cd /home/nobrucarneiro/develop/SaaS-roupas

# Verificar arquivos sensíveis
ls -la .env* 2>/dev/null && echo "⚠️ Encontrado .env na raiz!"
ls -la backend/.env* 2>/dev/null && echo "⚠️ Encontrado .env no backend!"
ls -la frontend/.env* 2>/dev/null && echo "⚠️ Encontrado .env no frontend!"

# Ver o que será commitado
git status

# Se aparecer .env ou .env.production, NÃO PROSSIGA!
```

✅ **Arquivos que DEVEM estar no Git:**
- `.env.example`
- `.env.production.example`

❌ **Arquivos que NÃO DEVEM estar no Git:**
- `.env`
- `.env.production`
- `.env.local`
- Qualquer arquivo com senhas/chaves reais

---

## 📋 PASSO A PASSO

### 1. Inicializar Repositório Local (se ainda não foi feito)

```bash
cd /home/nobrucarneiro/develop/SaaS-roupas

# Verificar se já é um repositório Git
git status

# Se NÃO for um repositório Git, inicializar:
git init
```

### 2. Adicionar Arquivos ao Stage

```bash
# Adicionar todos os arquivos (o .gitignore já protege os sensíveis)
git add .

# Verificar o que será commitado
git status

# IMPORTANTE: Verificar se não há arquivos sensíveis
git ls-files | grep -E '\.env$|\.env\.production$|\.key$|\.pem$|\.sql$'
# Não deve retornar NADA!
```

### 3. Fazer o Primeiro Commit

```bash
git commit -m "feat: Projeto completo SaaS Brás - Multi-tenant para lojistas

- Backend Laravel 11 com autenticação Sanctum
- Frontend Next.js 14 com TypeScript
- Multi-tenancy com isolamento completo
- Checkout Mercado Pago (plano Plus)
- Geração de conteúdo com IA (OpenAI)
- Docker Compose para dev e produção
- 27 testes feature (98 assertions)
- Guia completo de deploy
- Scripts de automação
- SSL com Let's Encrypt
- Backup/restore automatizado

Sistema pronto para produção!"
```

### 4. Criar Repositório no GitHub

**Opção A: Via Interface Web**

1. Acesse: https://github.com/new
2. Preencha:
   - **Nome:** `saas-bras` (ou `saas-roupas`)
   - **Descrição:** `Plataforma SaaS multi-tenant para lojistas - Laravel + Next.js`
   - **Visibilidade:** 
     - ✅ Private (recomendado para comercial)
     - ⬜ Public (apenas se for open source)
   - **⚠️ NÃO marque:** "Add README", "Add .gitignore", "Choose license"
3. Clique em "Create repository"
4. **COPIE a URL** que aparece (exemplo: `https://github.com/seu-usuario/saas-bras.git`)

**Opção B: Via GitHub CLI (se instalado)**

```bash
# Instalar gh CLI (se necessário)
# Ubuntu/Debian:
sudo apt install gh

# Ou via snap:
sudo snap install gh

# Autenticar
gh auth login

# Criar repositório privado
gh repo create saas-bras --private --source=. --remote=origin --push
```

### 5. Conectar ao Repositório Remoto (se usou Opção A)

```bash
# Adicionar remote (substitua SEU_USUARIO)
git remote add origin https://github.com/SEU_USUARIO/saas-bras.git

# Verificar
git remote -v
```

### 6. Fazer o Push

```bash
# Renomear branch para main (se necessário)
git branch -M main

# Push inicial
git push -u origin main
```

**Se der erro de autenticação:**

```bash
# Opção 1: Usar Personal Access Token (PAT)
# 1. Vá em: https://github.com/settings/tokens/new
# 2. Marque: repo (full control)
# 3. Gere o token
# 4. Use como senha quando fazer push

# Opção 2: Configurar SSH
ssh-keygen -t ed25519 -C "seu-email@example.com"
cat ~/.ssh/id_ed25519.pub
# Adicione em: https://github.com/settings/keys

# Trocar URL para SSH
git remote set-url origin git@github.com:SEU_USUARIO/saas-bras.git
git push -u origin main
```

---

## ✅ VERIFICAÇÃO PÓS-PUSH

### 1. Verificar no GitHub

Acesse: `https://github.com/SEU_USUARIO/saas-bras`

**Deve aparecer:**
- ✅ Todos os arquivos do projeto
- ✅ README.md renderizado
- ✅ Estrutura de pastas

**NÃO deve aparecer:**
- ❌ `.env` (raiz)
- ❌ `.env.production`
- ❌ `backend/.env`
- ❌ `frontend/.env.local`
- ❌ Arquivos da pasta `backups/`
- ❌ Certificados SSL

### 2. Verificar Arquivos Sensíveis

```bash
# No GitHub, procure por:
# - Vá em "Code" > Buscar (Ctrl+K)
# - Digite: .env
# - Deve encontrar apenas .env.example e .env.production.example

# Ou via linha de comando:
git ls-remote --heads origin | while read sha ref; do
  git ls-tree -r $sha | grep -E '\.env$|\.env\.production$'
done
# Não deve retornar nada!
```

---

## 🔄 COMMITS FUTUROS

Para próximas atualizações:

```bash
# Verificar mudanças
git status

# Adicionar arquivos
git add .

# Commit
git commit -m "feat: adiciona nova funcionalidade"
# ou
git commit -m "fix: corrige bug no checkout"
# ou
git commit -m "docs: atualiza guia de deploy"

# Push
git push origin main
```

### Convenção de Commits

Use prefixos semânticos:
- `feat:` - Nova funcionalidade
- `fix:` - Correção de bug
- `docs:` - Documentação
- `style:` - Formatação (sem mudança de código)
- `refactor:` - Refatoração
- `test:` - Adicionar/corrigir testes
- `chore:` - Manutenção (build, configs)

---

## 🌿 BRANCHES (Opcional)

Para trabalhar com branches:

```bash
# Criar branch para nova feature
git checkout -b feature/nova-funcionalidade

# Trabalhar normalmente...
git add .
git commit -m "feat: implementa nova funcionalidade"

# Push da branch
git push -u origin feature/nova-funcionalidade

# No GitHub, criar Pull Request
# Depois de mergear, voltar para main:
git checkout main
git pull origin main
```

---

## 🔐 .github/workflows (CI/CD - Futuro)

Para CI/CD automático, criar `.github/workflows/tests.yml`:

```yaml
name: Tests

on:
  push:
    branches: [ main ]
  pull_request:
    branches: [ main ]

jobs:
  laravel-tests:
    runs-on: ubuntu-latest
    
    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_PASSWORD: postgres
          POSTGRES_DB: testing
        ports:
          - 5432:5432
        
      redis:
        image: redis:7
        ports:
          - 6379:6379
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Setup PHP
      uses: shivammathur/setup-php@v2
      with:
        php-version: 8.3
        extensions: pgsql, redis
    
    - name: Install Dependencies
      working-directory: backend
      run: composer install
    
    - name: Run Tests
      working-directory: backend
      run: php artisan test
```

---

## 🆘 PROBLEMAS COMUNS

### Erro: "fatal: remote origin already exists"

```bash
git remote remove origin
git remote add origin https://github.com/SEU_USUARIO/saas-bras.git
```

### Erro: "Updates were rejected"

```bash
# Forçar push (CUIDADO: sobrescreve o remoto)
git push -u origin main --force

# Ou fazer pull primeiro
git pull origin main --rebase
git push -u origin main
```

### Commitou arquivo sensível por acidente

```bash
# PARAR IMEDIATAMENTE

# 1. Remover do Git (mas manter no disco)
git rm --cached .env.production

# 2. Commit da remoção
git commit -m "chore: remove arquivo sensível"

# 3. Push
git push origin main

# 4. IMPORTANTE: Trocar TODAS as senhas/chaves que estavam no arquivo!
```

### Arquivo grande demais (>100MB)

```bash
# Git LFS para arquivos grandes
git lfs install
git lfs track "*.dump"
git lfs track "*.sql.gz"
git add .gitattributes
git commit -m "chore: adiciona Git LFS"
```

---

## 📝 CHECKLIST FINAL

Antes de fazer push, verifique:

- [ ] `.gitignore` configurado corretamente
- [ ] Nenhum arquivo `.env` com valores reais no Git
- [ ] README.md atualizado
- [ ] Testes passando localmente
- [ ] Sem credenciais hardcoded no código
- [ ] Sem TODOs críticos pendentes
- [ ] Documentação atualizada

---

## 🎉 PRONTO!

Seu projeto está no GitHub de forma segura!

**Próximos passos:**
1. Configurar proteção da branch main (Settings > Branches)
2. Adicionar colaboradores (Settings > Collaborators)
3. Configurar GitHub Actions (CI/CD)
4. Configurar Dependabot (atualizações de dependências)

---

**URL do repositório:** `https://github.com/SEU_USUARIO/saas-bras`
