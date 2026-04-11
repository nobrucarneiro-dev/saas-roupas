# ⚡ Verificação Rápida - Integração Mercado Pago

Execute estes comandos para validar a implementação:

## 1. Verificar Arquivos Criados

```bash
# Verificar Service
ls -lh backend/app/Services/MercadoPagoService.php

# Verificar Controller
ls -lh backend/app/Http/Controllers/Painel/PainelCheckoutController.php

# Verificar documentação
ls -lh INTEGRACAO_MERCADOPAGO.md INSTALACAO_MP.md CHECKLIST_T4.1.md
```

## 2. Verificar Configurações

```bash
# Verificar dependência no composer.json
cd backend
grep -A 2 "mercadopago" composer.json

# Verificar config/services.php
grep -A 4 "mercadopago" config/services.php

# Verificar config/app.php
grep "frontend_url" config/app.php
```

## 3. Verificar Rotas

```bash
cd backend
php artisan route:list | grep checkout
# Deve mostrar: POST | api/painel/pedidos/{id}/checkout
```

## 4. Validar Sintaxe PHP

```bash
# Validar Service
php -l backend/app/Services/MercadoPagoService.php

# Validar Controller
php -l backend/app/Http/Controllers/Painel/PainelCheckoutController.php
```

## 5. Instalar Dependências

```bash
cd backend
composer install
# ou
composer require mercadopago/dx-php
```

## 6. Configurar .env

```bash
# Verificar se variáveis existem no .env
cd backend
grep -E "MP_|FRONTEND_URL" .env
```

Se não existirem, adicione:
```env
FRONTEND_URL=http://localhost:3001
MP_ACCESS_TOKEN=TEST-seu-token
MP_PUBLIC_KEY=TEST-sua-chave
```

## 7. Teste Rápido de Sintaxe

```bash
cd backend
# Validar sintaxe de todos os arquivos novos
php -l app/Services/MercadoPagoService.php && \
php -l app/Http/Controllers/Painel/PainelCheckoutController.php && \
echo "✅ Sintaxe OK!"
```

## 8. Verificar Estrutura do Projeto

```bash
# Ver estrutura do diretório Services
tree backend/app/Services/

# Ver estrutura do diretório Controllers/Painel
tree backend/app/Http/Controllers/Painel/
```

## 9. Teste de API (Requer servidor rodando)

```bash
# Iniciar servidor
cd backend
php artisan serve

# Em outro terminal, fazer login
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"seu@email.com","password":"senha"}'

# Obter token e testar checkout (substitua {TOKEN} e {ORDER_ID})
curl -X POST http://localhost:8000/api/painel/pedidos/{ORDER_ID}/checkout \
  -H "Authorization: Bearer {TOKEN}" \
  -H "Content-Type: application/json"
```

## 10. Checklist Final

- [ ] Arquivos criados existem
- [ ] Dependência no composer.json
- [ ] Configurações em config/services.php
- [ ] Configurações em config/app.php
- [ ] Rota registrada em routes/api.php
- [ ] Sintaxe PHP válida
- [ ] Variáveis no .env
- [ ] Dependências instaladas (composer install)
- [ ] Servidor roda sem erros
- [ ] Endpoint responde (teste com cURL)

## Resultado Esperado

Se tudo estiver correto:

✅ Todos os arquivos existem  
✅ Sintaxe PHP válida  
✅ Rota registrada e funcionando  
✅ Endpoint responde com 200 ou erro específico (403/404)  
✅ Logs não mostram erros fatais  

## Em Caso de Erro

### Erro: Class not found
```bash
cd backend
composer dump-autoload
php artisan config:clear
```

### Erro: Route not found
```bash
cd backend
php artisan route:clear
php artisan route:cache
```

### Erro: Config cached
```bash
cd backend
php artisan config:clear
php artisan cache:clear
```

## Próximo Passo

Se todas as verificações passarem:
1. Configure as credenciais de teste do Mercado Pago
2. Execute o script de teste: `./backend/TESTE_CHECKOUT.sh`
3. Valide o checkout no navegador

---

**Tempo estimado:** 5-10 minutos
