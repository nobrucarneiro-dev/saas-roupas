# Melhorias e Recomendações Técnicas

## Críticas (implementar antes do piloto)

### 1. Índices no banco
Sem índices compostos, queries multi-tenant ficam lentas com volume.
```sql
CREATE INDEX idx_products_tenant_active ON products(tenant_id, active);
CREATE INDEX idx_orders_tenant_status ON orders(tenant_id, status);
CREATE INDEX idx_product_events_tenant_date ON product_events(tenant_id, created_at);
CREATE UNIQUE INDEX idx_products_tenant_slug ON products(tenant_id, slug);
```

### 2. Validação do limite de produtos no plano basic
Criar um `Policy` ou `Rule` no Laravel que bloqueia criação de produto quando:
```php
// ProductPolicy@create
$activeCount = Product::where('tenant_id', $tenant->id)->where('active', true)->count();
$plan = $tenant->subscription->plan;
return !($plan === 'basic' && $activeCount >= 50);
```

### 3. Rate limiting nos endpoints públicos
Endpoints da loja pública podem ser abusados por bots.
```php
// No RouteServiceProvider ou nas rotas
Route::middleware(['throttle:60,1'])->group(function () {
    // rotas públicas
});
Route::middleware(['throttle:10,1'])->group(function () {
    // POST /api/{slug}/pedidos
});
```

### 4. Soft delete em produtos
Produtos deletados quebram `order_items` que referenciam o produto.
```php
// Adicionar nas migrations
$table->softDeletes();
// Model
use SoftDeletes;
```

### 5. Snapshot de nome do produto no order_item
Além de salvar `price`, salvar também `product_name` para preservar histórico:
```sql
ALTER TABLE order_items ADD COLUMN product_name varchar;
```

---

## Importantes (implementar na Fase 2-3)

### 6. Paginação nas listagens
Todos os endpoints de listagem devem paginar:
```php
// Padrão: ?page=1&per_page=20
Product::paginate(request('per_page', 20));
```

### 7. Ordenação de imagens no produto
Campo `images` é JSON array — preservar ordem importa para exibição.
Adicionar campo `cover_image_index` ou usar o primeiro item do array como capa.

### 8. Webhook de eventos (futuro)
Para integrações, emitir eventos via webhook quando status de pedido mudar.
Tabela `webhooks` com URL, secret e log de entregas.

### 9. Health check endpoint
```
GET /api/health
→ { "status": "ok", "db": "ok", "redis": "ok", "r2": "ok" }
```
Útil para monitoramento e Docker healthcheck.

### 10. Logs estruturados
Usar `Log::channel('daily')->info()` com contexto tenant_id em todas as actions críticas (criação de pedido, mudança de status, upload de imagem).

---

## Segurança

### 11. Validar que o tenant_id nas rotas pertence ao usuário autenticado
O middleware `BelongsToTenant` deve ser aplicado consistentemente. Risco: um `tenant_member` acessando dados de outro tenant via UUID na URL.

### 12. CORS configurado corretamente
```php
// config/cors.php
'allowed_origins' => [env('FRONTEND_URL')],
'supports_credentials' => true, // obrigatório para cookie SPA
```

### 13. Sanitizar o slug do tenant
```php
// Antes de salvar
$slug = Str::slug($name); // garante formato URL-safe
// Verificar unicidade
```

### 14. Expiração do convite
Validar `expires_at` no endpoint `aceitar-convite`:
```php
if ($invitation->expires_at < now()) {
    return response()->json(['error' => 'Convite expirado'], 422);
}
```

---

## Performance

### 15. Cache de dados da loja pública
A rota `GET /api/{slug}` é chamada em toda visita à loja. Cachear por 5min:
```php
$loja = Cache::remember("loja:{$slug}", 300, fn() => Tenant::where('slug', $slug)->first());
```

### 16. Eager loading para evitar N+1
```php
// No catálogo público
Product::with(['tenant'])->where('tenant_id', $tenant->id)->active()->get();

// No painel de pedidos
Order::with('items.product')->where('tenant_id', $tenantId)->paginate(20);
```

### 17. Queue worker em produção
Garantir que o worker está rodando no Docker Compose de produção:
```yaml
# docker-compose.prod.yml
laravel-queue:
  image: laravel_app
  command: php artisan queue:work --sleep=3 --tries=3
  restart: unless-stopped
```

---

## DX (Developer Experience)

### 18. Factories e Seeders completos
Para desenvolvimento local, ter seeders que criam cenário realista:
- 1 super_admin
- 2 tenants (lojadopai + minhaloja)
- 1 tenant_owner por tenant
- 1 tenant_member por tenant
- 10 produtos por tenant
- 5 pedidos por tenant

### 19. Postman / Bruno collection
Documentar todas as rotas com exemplos de request/response em uma collection exportável.

### 20. Makefile para comandos comuns
```makefile
up:     docker compose -f docker-compose.dev.yml up -d
down:   docker compose -f docker-compose.dev.yml down
shell:  docker compose -f docker-compose.dev.yml exec laravel bash
migrate: docker compose -f docker-compose.dev.yml exec laravel php artisan migrate
seed:   docker compose -f docker-compose.dev.yml exec laravel php artisan db:seed
```
