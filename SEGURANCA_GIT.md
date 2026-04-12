# 🚨 ARQUIVOS SENSÍVEIS - NÃO COMMITAR

**NUNCA** commite estes arquivos no Git:

## Arquivos de Ambiente
- `.env` (raiz)
- `.env.production` (produção real)
- `.env.local`
- `backend/.env`
- `frontend/.env.local`

## Certificados SSL
- `docker/nginx/ssl/*`
- `docker/nginx/certbot/conf/*`
- Qualquer arquivo `.pem`, `.key`, `.crt`

## Backups
- `backups/*`
- Qualquer arquivo `.sql` ou `.sql.gz`

## Logs
- `*.log`
- `backend/storage/logs/*.log`

## Chaves de API
- Mercado Pago credentials
- OpenAI API keys
- Cloudflare R2 keys
- Database passwords

## O Que Pode Commitar
✅ `.env.example` (template sem valores reais)
✅ `.env.production.example` (template sem valores reais)
✅ Código fonte
✅ Configurações Docker
✅ Documentação
✅ Scripts de deploy

---

## Verificação Antes de Commitar

```bash
# Ver o que será commitado
git status

# Ver conteúdo dos arquivos staged
git diff --cached

# Verificar se não há arquivos sensíveis
git ls-files | grep -E '\.env$|\.env\.production$|\.key$|\.pem$'

# Não deve retornar nada!
```

---

## Em Caso de Commit Acidental

Se você commitou acidentalmente um arquivo sensível:

```bash
# Remover do Git mas manter no disco
git rm --cached .env.production

# Commit da remoção
git commit -m "Remove arquivo sensível"

# Se já fez push, será necessário:
# 1. Trocar TODAS as senhas/chaves expostas
# 2. Considerar git filter-branch ou BFG Repo-Cleaner
```

---

**⚠️ IMPORTANTE:** Este `.gitignore` já protege estes arquivos, mas sempre verifique antes de fazer push!
