# Autenticação e Controle de Acesso

## Biblioteca
Laravel Sanctum — autenticação híbrida:
- **Cookie-based (SPA):** painel Next.js. HttpOnly, secure, token não exposto no JS.
- **Bearer token:** integrações futuras (mobile, webhooks).

---

## Roles e Permissões

| Role | tenant_id | Descrição |
|---|---|---|
| `super_admin` | NULL | Dono da plataforma |
| `tenant_owner` | uuid | Lojista dono da loja |
| `tenant_member` | uuid | Funcionário convidado |

| Recurso | super_admin | tenant_owner | tenant_member |
|---|---|---|---|
| Ver todos os tenants | ✓ | ✗ | ✗ |
| Criar/suspender tenants | ✓ | ✗ | ✗ |
| Convidar colaboradores | ✓ | ✓ (só próprio) | ✗ |
| Gerenciar produtos | ✓ | ✓ | ✓ |
| Ver/atualizar pedidos | ✓ | ✓ | ✓ |
| Editar dados da loja | ✓ | ✓ | ✗ |
| Ver analytics | ✓ | ✓ | ✗ |
| Ver assinatura | ✓ | ✓ | ✗ |

---

## Fluxos de Autenticação

### Login SPA (cookie)
```
1. GET  /sanctum/csrf-cookie       → pega cookie XSRF
2. POST /api/auth/login            → email + password
3. Cookie httpOnly setado
4. Todas as requisições seguintes usam cookie automaticamente
5. 401 → redirecionar para /login no Next.js
```

### Recuperação de senha
```
1. POST /api/auth/esqueci-senha    → envia email com link (expira 60min)
2. Usuário clica → Next.js extrai token da URL
3. POST /api/auth/resetar-senha   → token + email + nova senha
4. Laravel valida, atualiza senha, invalida token
5. Redirecionar para /login com mensagem de sucesso
```
Tabela usada: `password_reset_tokens`

### Verificação de email
```
1. Usuário convidado recebe email de verificação
2. GET /api/auth/verificar-email/{id}/{hash}
3. Laravel marca email_verified_at
4. Redirecionar para /painel
```

### Convite de colaboradores
```
1. POST /api/painel/equipe/convidar  { email, role }
2. Cria registro em `invitations` com token único (expira 48h)
3. Email enviado: {FRONTEND_URL}/convite?token=xxx
4. Convidado preenche nome + senha
5. POST /api/auth/aceitar-convite  { token, name, password }
6. Cria user, marca accepted_at, login automático → /painel
```

### Troca de senha (autenticado)
```
POST /api/auth/trocar-senha
body: { senha_atual, nova_senha, nova_senha_confirmation }

Validações:
- senha_atual bate com hash atual
- nova_senha >= 8 caracteres
- nova_senha_confirmation === nova_senha
- após troca: invalidar TODAS as outras sessões ativas
```

### Revogar sessões (super_admin)
```
DELETE /api/admin/usuarios/{id}/sessoes
→ $user->tokens()->delete() + regenera session
```

---

## Middlewares Laravel

```php
// Todas as rotas protegidas
->middleware(['auth:sanctum'])

// Por role
->middleware(['auth:sanctum', 'role:super_admin'])
->middleware(['auth:sanctum', 'role:tenant_owner,tenant_member'])
->middleware(['auth:sanctum', 'role:tenant_owner'])

// Email verificado obrigatório
->middleware(['auth:sanctum', 'verified'])
```

---

## Configuração Sanctum (`.env`)
```env
SANCTUM_STATEFUL_DOMAINS=localhost:3001,painel.seudominio.com
SESSION_DOMAIN=localhost
FRONTEND_URL=http://localhost:3001
```
