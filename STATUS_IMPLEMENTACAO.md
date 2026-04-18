# STATUS DA IMPLEMENTAÇÃO - TAREFA 3
## Data: 2026-04-18

---

## ✅ CONCLUÍDO

### TAREFA 1 — Upload de Imagens para R2
- ✅ Credenciais configuradas
- ✅ Upload funcionando
- ✅ Conversão WebP funcionando
- ✅ Teste completo validado

### TAREFA 2 — Planos FREE e PAGO
- ✅ Migration: coluna `plan` em tenants
- ✅ Migration: tabela `customers`
- ✅ Migration: tabela `addresses`
- ✅ Migration: tabela `reviews`
- ✅ Migration: coluna `customer_id` em orders
- ✅ Models criados: Customer, Address, Review
- ✅ Models atualizados: Tenant, Order

### TAREFA 3 — Rotas da API (EM PROGRESSO)

**Controllers Criados:**
- ✅ CepController (implementado e testável)
- ✅ CustomerAuthController (implementado)
- ⏳ CustomerAddressController (criado, pendente implementação)
- ⏳ CustomerOrderController (criado, pendente implementação)
- ⏳ ReviewController (criado, pendente implementação)
- ⏳ ReviewModerationController (criado, pendente implementação)

**Funcionalidades Implementadas:**
1. ✅ **Consulta CEP** (ViaCEP)
   - GET /api/{slug}/cep/{cep}
   - Funcionando e testável

2. ✅ **Autenticação do Cliente Final**
   - POST /api/{slug}/auth/registro (cadastro)
   - POST /api/{slug}/auth/login
   - POST /api/{slug}/auth/logout
   - GET /api/{slug}/auth/me
   - POST /api/{slug}/auth/esqueci-senha
   - POST /api/{slug}/auth/resetar-senha

---

## ⏳ PENDENTE

### Configurações Necessárias:
- [ ] Configurar guard 'customer' em config/auth.php
- [ ] Adicionar todas as rotas em routes/api.php
- [ ] Criar FormRequests de validação

### Controllers a Implementar:
- [ ] CustomerAddressController (CRUD de endereços)
- [ ] CustomerOrderController (histórico de pedidos)
- [ ] ReviewController (criar e listar reviews)
- [ ] ReviewModerationController (aprovar/deletar reviews)

### TAREFA 4 — Seeds
- [ ] SuperAdminSeeder
- [ ] TenantPilotoSeeder (loja "oliveira")
- [ ] ProductSeeder (5 produtos de exemplo)

### TAREFA 5 — Loja Pública (Frontend)
- [ ] Badge de segurança Mercado Pago
- [ ] Seção de depoimentos
- [ ] Botão "Avaliar esta loja"
- [ ] Lógica de planos (basic vs plus)

### TAREFA 6 — Validação Final
- [ ] Checklist completo
- [ ] Testes de integração

---

## 📝 PRÓXIMOS PASSOS IMEDIATOS

1. Configurar guard 'customer' no auth.php
2. Implementar controllers restantes
3. Configurar rotas no api.php
4. Testar endpoints criados
5. Criar seeds (TAREFA 4)

---

## 🔧 COMANDOS ÚTEIS

### Testar CEP:
```bash
curl https://api.feirafy.com.br/api/oliveira/cep/01310100
```

### Testar Registro de Cliente:
```bash
curl -X POST https://api.feirafy.com.br/api/oliveira/auth/registro \
  -H "Content-Type: application/json" \
  -d '{"name":"João Silva","email":"joao@teste.com","password":"senha123","password_confirmation":"senha123"}'
```

### Copiar arquivos para container:
```bash
docker compose -f docker-compose.prod.yml cp backend/app/Http/Controllers/ laravel:/var/www/app/Http/Controllers/
```

### Atualizar autoloader:
```bash
docker compose -f docker-compose.prod.yml exec laravel composer dump-autoload
```
