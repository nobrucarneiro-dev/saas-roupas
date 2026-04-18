# 🔧 Correções Necessárias no Servidor

## Problemas Corrigidos

### 1. ✅ AdminController - Erro de middleware
**Problema:** Call to undefined method AdminController::middleware()
**Solução:** Removido construtor com middleware (já aplicado nas rotas)
**Status:** Corrigido no código

### 2. ✅ Link público errado
**Problema:** Mostra "https://seudominio.com/oliveira"
**Solução:** Adicionado campo `public_link` no TenantResource
**Status:** Corrigido no código

### 3. ⚠️ Variável PUBLIC_URL faltando no servidor
**Status:** Precisa ser adicionada manualmente

---

## 📋 INSTRUÇÕES PARA EXECUTAR NO SERVIDOR

### Passo 1: Conectar no servidor
```bash
ssh root@161.35.50.140
```

### Passo 2: Adicionar variável PUBLIC_URL
```bash
cd /var/www

# Abrir o arquivo .env
nano .env

# Adicionar esta linha após FRONTEND_URL:
# PUBLIC_URL=https://feirafy.com.br
# (ajuste o domínio conforme necessário)

# Salvar: Ctrl+O, Enter, Ctrl+X
```

### Passo 3: Fazer deploy das correções
```bash
cd /root/saas-bras

# Pull das alterações
git pull origin main

# Rebuild e restart
docker compose -f docker-compose.prod.yml down
docker compose -f docker-compose.prod.yml up -d --build

# Aguardar containers iniciarem (1-2 minutos)
docker compose -f docker-compose.prod.yml ps

# Limpar cache do Laravel
docker compose -f docker-compose.prod.yml exec backend php artisan config:clear
docker compose -f docker-compose.prod.yml exec backend php artisan cache:clear
```

### Passo 4: Verificar logs
```bash
# Ver logs do backend
docker compose -f docker-compose.prod.yml logs -f backend

# Pressione Ctrl+C para sair
```

---

## 🧪 Testar as Correções

1. **Login como super_admin**: Não deve mais dar erro de middleware
2. **Página Minha Loja**: O "Link público" deve mostrar o domínio correto (ex: https://feirafy.com.br/oliveira)
3. **Página de Equipe**: Deve carregar normalmente

---

## 📝 Nota sobre Imagens dos Produtos

Se as imagens dos produtos continuarem não aparecendo, verifique:

1. **Variável AWS_URL no .env**:
   ```bash
   # Deve estar preenchida com a URL pública do R2
   AWS_URL=https://pub-XXXXX.r2.dev
   ```

2. **Upload das imagens**:
   - As imagens devem ser enviadas pelo painel
   - Serão automaticamente convertidas para WebP
   - URLs serão armazenadas no banco de dados

3. **Verificar no banco**:
   ```sql
   # Conectar no PostgreSQL
   docker compose -f docker-compose.prod.yml exec postgres psql -U postgres -d saas_bras
   
   # Ver imagens de um produto
   SELECT id, name, images FROM products WHERE tenant_id = '<id-do-tenant>' LIMIT 5;
   
   # Sair: \q
   ```

---

## 🆘 Se ainda houver problemas

Execute e envie os logs:
```bash
docker compose -f docker-compose.prod.yml logs backend --tail=100 > logs_backend.txt
cat logs_backend.txt
```
