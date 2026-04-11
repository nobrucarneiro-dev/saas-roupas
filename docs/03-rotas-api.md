# Referência de Rotas da API

Base URL: `https://api.seudominio.com`

---

## Públicas — sem autenticação (loja pública)

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/{slug}` | Info da loja |
| GET | `/api/{slug}/produtos` | Catálogo de produtos |
| GET | `/api/{slug}/produtos/{slug}` | Produto individual |
| POST | `/api/{slug}/pedidos` | Registrar pedido (WhatsApp flow) |
| POST | `/api/{slug}/eventos` | Registrar evento de analytics (assíncrono) |

---

## Auth — sem autenticação

| Método | Rota | Descrição |
|---|---|---|
| GET | `/sanctum/csrf-cookie` | Cookie XSRF (obrigatório antes do login SPA) |
| POST | `/api/auth/login` | Login → seta cookie de sessão |
| POST | `/api/auth/logout` | Destroi sessão |
| GET | `/api/auth/me` | Usuário autenticado + role |
| POST | `/api/auth/esqueci-senha` | Envia email de reset (expira 60min) |
| POST | `/api/auth/resetar-senha` | token + email + nova_senha |
| GET | `/api/auth/verificar-email/{id}/{hash}` | Verificação de email |
| POST | `/api/auth/aceitar-convite` | token + name + password → cria user + login |

---

## Auth — autenticado

| Método | Rota | Descrição |
|---|---|---|
| POST | `/api/auth/trocar-senha` | Troca senha + invalida outras sessões |

---

## Painel — tenant_owner e tenant_member

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/painel/loja` | Dados da loja do tenant autenticado |
| GET | `/api/painel/produtos` | Lista produtos |
| POST | `/api/painel/produtos` | Criar produto |
| PUT | `/api/painel/produtos/{id}` | Editar produto |
| DELETE | `/api/painel/produtos/{id}` | Deletar produto |
| GET | `/api/painel/pedidos` | Lista pedidos |
| PUT | `/api/painel/pedidos/{id}/status` | Atualizar status do pedido |

---

## Painel — tenant_owner apenas

| Método | Rota | Descrição |
|---|---|---|
| PUT | `/api/painel/loja` | Editar dados da loja |
| GET | `/api/painel/analytics` | Métricas resumidas |
| GET | `/api/painel/assinatura` | Dados do plano atual |
| GET | `/api/painel/equipe` | Listar membros |
| POST | `/api/painel/equipe/convidar` | Convidar por email |
| DELETE | `/api/painel/equipe/{id}` | Remover membro |

---

## Admin — super_admin apenas

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/admin/tenants` | Listar todos os tenants |
| POST | `/api/admin/tenants` | Criar tenant manualmente |
| PUT | `/api/admin/tenants/{id}` | Editar tenant |
| PUT | `/api/admin/tenants/{id}/status` | Ativar/suspender tenant |
| GET | `/api/admin/tenants/{id}/usuarios` | Usuários do tenant |
| POST | `/api/admin/convidar` | Convidar colaborador |
| GET | `/api/admin/metricas` | Visão geral da plataforma |
| DELETE | `/api/admin/usuarios/{id}/sessoes` | Revogar sessões do usuário |

---

## Payloads de Exemplo

### POST /api/auth/login
```json
{ "email": "owner@loja.com", "password": "senha123" }
```

### POST /api/painel/produtos
```json
{
  "name": "Camiseta Básica",
  "price": 49.90,
  "description": "100% algodão",
  "stock": 100,
  "active": true
}
```
> Imagens enviadas via multipart/form-data separado ou após criação.

### POST /api/{slug}/pedidos
```json
{
  "customer_name": "João Silva",
  "customer_phone": "11999999999",
  "items": [
    { "product_id": "uuid", "quantity": 2 }
  ]
}
```

### POST /api/{slug}/eventos
```json
{
  "product_id": "uuid",
  "action": "whatsapp_click"
}
```
> Processado via queue — responde 202 Accepted imediatamente.
