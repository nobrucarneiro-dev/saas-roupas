# Context Mini — SaaS Roupas

Stack: Laravel 11 + Next.js 14 + PostgreSQL + Sanctum
Multi-tenant: todo model usa trait BelongsToTenant, filtra por tenant_id
Roles: super_admin (tenant_id null), tenant_owner, tenant_member
Storage: Cloudflare R2, disco 'r2', path: tenants/{slug}/produtos/{uuid}.webp
API responses: { data, message, status }
Rotas painel: /api/painel/* (auth:sanctum + role:tenant_owner,tenant_member)
Rotas públicas: /api/{slug}/*
EOF
```

Agora nos próximos chats usa `@CONTEXT-MINI.md` em vez de `@CONTEXT.md` para tarefas simples — consome muito menos token.

**Para o Chat 1 do carrinho:**
```
@CONTEXT-MINI.md Adicionar campo sizes ao produto.
1. Migration: coluna sizes json nullable em products
2. Product model: sizes no fillable e cast array  
3. ProductResource: incluir sizes
4. ProdutoController: aceitar sizes no store/update
5. Formulário no painel: campo para tamanhos