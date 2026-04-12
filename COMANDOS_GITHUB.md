# 🚀 COMANDOS PARA SUBIR NO GITHUB
# SaaS Brás - Guia Rápido

## ✅ PREPARAÇÃO CONCLUÍDA

- ✅ `.gitignore` atualizado com proteção completa
- ✅ Arquivos `.gitignore` criados em diretórios do Laravel
- ✅ Scripts de verificação de segurança criados
- ✅ Documentação de segurança criada

---

## 🔒 VERIFICAÇÃO DE SEGURANÇA

Antes de qualquer push, SEMPRE execute:

```bash
cd /home/nobrucarneiro/develop/SaaS-roupas

# Verificar segurança
./scripts/verify-security.sh
```

Este script verifica:
- ✅ Nenhum arquivo `.env` sensível
- ✅ Nenhum certificado SSL
- ✅ Nenhum backup
- ✅ Nenhum arquivo staged incorretamente

---

## 🚀 OPÇÃO 1: SCRIPT AUTOMÁTICO (RECOMENDADO)

Use o script que faz tudo de forma segura:

```bash
cd /home/nobrucarneiro/develop/SaaS-roupas

# Push automático com verificação
./scripts/safe-push.sh
```

O script irá:
1. ✅ Verificar segurança
2. ✅ Adicionar arquivos
3. ✅ Verificar novamente
4. ✅ Fazer commit
5. ✅ Fazer push

---

## 🔧 OPÇÃO 2: COMANDOS MANUAIS

Se preferir fazer manualmente:

### 1. Verificar Segurança

```bash
cd /home/nobrucarneiro/develop/SaaS-roupas

# Verificação obrigatória
./scripts/verify-security.sh
```

### 2. Adicionar Arquivos

```bash
# Adicionar todos os arquivos
git add .

# Ver o que será commitado
git status
```

### 3. Verificar Novamente (CRÍTICO!)

```bash
# Verificar se não há arquivos sensíveis no stage
git diff --cached --name-only | grep -E '\.env$|\.env\.production$|\.key$|\.pem$|\.sql$'

# ❗ Se retornar ALGO, NÃO PROSSIGA!
# Remove do stage com: git reset HEAD <arquivo>
```

### 4. Fazer Commit

```bash
git commit -m "docs: adiciona guia de deploy e segurança GitHub

- Atualiza .gitignore com proteções de produção
- Adiciona guia completo de setup no GitHub
- Adiciona scripts de verificação de segurança
- Adiciona documentação de segurança Git
- Protege certificados SSL e backups"
```

### 5. Push para GitHub

```bash
# Se o repositório já existe no GitHub
git push origin main

# Se NÃO existe, criar primeiro:
# 1. Vá em: https://github.com/new
# 2. Crie o repositório (privado recomendado)
# 3. Copie a URL
# 4. Execute:

git remote add origin https://github.com/SEU_USUARIO/saas-bras.git
git branch -M main
git push -u origin main
```

---

## 📝 PRIMEIRO PUSH (Se ainda não tem repositório)

Se você ainda NÃO criou o repositório no GitHub:

### Via GitHub CLI (Mais Fácil)

```bash
# Instalar GitHub CLI (se necessário)
sudo snap install gh

# Autenticar
gh auth login

# Criar repositório PRIVADO e fazer push
gh repo create saas-bras \
  --private \
  --source=. \
  --remote=origin \
  --description "Plataforma SaaS multi-tenant para lojistas - Laravel + Next.js" \
  --push
```

### Via Interface Web

```bash
# 1. Criar repositório em: https://github.com/new
#    - Nome: saas-bras
#    - Visibilidade: Private (recomendado)
#    - NÃO marque README, .gitignore ou license

# 2. Conectar e fazer push:
git remote add origin https://github.com/SEU_USUARIO/saas-bras.git
git branch -M main
git push -u origin main
```

---

## ⚠️ AUTENTICAÇÃO

Se der erro de autenticação:

### Opção 1: Personal Access Token (PAT)

```bash
# 1. Crie um token em: https://github.com/settings/tokens/new
# 2. Marque: repo (full control)
# 3. Copie o token
# 4. Use como senha quando fazer push

# Para não precisar digitar sempre:
git config --global credential.helper store
# Na próxima vez que fizer push, use o PAT como senha
```

### Opção 2: SSH

```bash
# 1. Gerar chave SSH
ssh-keygen -t ed25519 -C "seu-email@example.com"

# 2. Copiar chave pública
cat ~/.ssh/id_ed25519.pub

# 3. Adicionar em: https://github.com/settings/keys

# 4. Trocar URL do remote para SSH
git remote set-url origin git@github.com:SEU_USUARIO/saas-bras.git

# 5. Push
git push origin main
```

---

## 🔍 VERIFICAÇÃO PÓS-PUSH

Após fazer push, verifique no GitHub:

### ✅ Deve Aparecer

- ✅ Todos os arquivos do projeto
- ✅ `.env.example`
- ✅ `.env.production.example`
- ✅ README.md renderizado
- ✅ Documentação completa

### ❌ NÃO Deve Aparecer

- ❌ `.env` (raiz)
- ❌ `.env.production`
- ❌ `backend/.env`
- ❌ `frontend/.env.local`
- ❌ Pasta `backups/`
- ❌ Certificados SSL
- ❌ Arquivos `.sql` ou `.sql.gz`

### Verificar no GitHub

```bash
# Busque no repositório GitHub:
# - Vá em "Code"
# - Pressione "/" ou Ctrl+K
# - Busque por ".env"
# - Deve encontrar APENAS .env.example e .env.production.example
```

---

## 🔄 PRÓXIMOS PUSHES

Para commits futuros:

```bash
# Sempre verificar segurança primeiro
./scripts/verify-security.sh

# Usar o script automático
./scripts/safe-push.sh

# Ou manualmente:
git add .
git commit -m "feat: descrição da mudança"
git push origin main
```

---

## 📚 DOCUMENTAÇÃO COMPLETA

Para mais detalhes, consulte:

- 📖 `GITHUB_SETUP.md` - Guia completo de setup
- 🔒 `SEGURANCA_GIT.md` - Guia de segurança Git
- ✅ Verificação: `./scripts/verify-security.sh`
- 🚀 Push seguro: `./scripts/safe-push.sh`

---

## 🆘 PROBLEMAS?

### Arquivo sensível foi commitado

```bash
# PARE IMEDIATAMENTE

# Remover do stage (antes de push)
git reset HEAD .env.production

# Remover do último commit (antes de push)
git reset --soft HEAD~1

# Se JÁ FEZ PUSH:
git rm --cached .env.production
git commit -m "chore: remove arquivo sensível"
git push origin main

# ⚠️ IMPORTANTE: Troque TODAS as senhas/chaves expostas!
```

### Erro: "Updates were rejected"

```bash
# Pull primeiro
git pull origin main --rebase
git push origin main

# Ou force (CUIDADO!)
git push origin main --force
```

---

## ✅ STATUS ATUAL

```bash
Repositório: Pronto para push
Branch: main
Remote: origin (verificar com: git remote -v)
Arquivos novos:
  - .env.production.example
  - GITHUB_SETUP.md
  - SEGURANCA_GIT.md
  - scripts/verify-security.sh
  - scripts/safe-push.sh
```

---

## 🎯 COMANDO ÚNICO

**Para fazer tudo de uma vez (mais seguro):**

```bash
cd /home/nobrucarneiro/develop/SaaS-roupas && ./scripts/safe-push.sh
```

**Ou manualmente:**

```bash
cd /home/nobrucarneiro/develop/SaaS-roupas
./scripts/verify-security.sh
git add .
git commit -m "docs: adiciona guia de deploy e segurança GitHub"
git push origin main
```

---

**🎉 PRONTO! Seu código estará seguro no GitHub!**
