# Storage de Imagens e WhatsApp

## Cloudflare R2

### Estrutura de pastas
```
bucket/
└── tenants/
    └── {slug}/
        ├── produtos/
        │   ├── {uuid}-1.webp
        │   └── {uuid}-2.webp
        └── logo/
            └── {uuid}.webp
```

### Regras de upload
- Nome do arquivo: `Str::uuid()` — nunca usar nome original do usuário
- Formato: converter para `.webp` (recomendado)
- Tamanho máximo: 2MB por imagem
- Tipos aceitos: `jpg`, `jpeg`, `png`, `webp`
- Máximo de **5 imagens por produto**
- Ao deletar produto: deletar todas as imagens do R2
- Ao atualizar imagem: deletar a antiga antes de salvar a nova

### Código Laravel
```php
// Upload produto
$path = "tenants/{$tenant->slug}/produtos/" . Str::uuid() . ".webp";
Storage::disk('r2')->put($path, $file);
$url = Storage::disk('r2')->url($path);
// salvar $url no campo images[] do produto

// Upload logo
$path = "tenants/{$tenant->slug}/logo/" . Str::uuid() . ".webp";
```

### config/filesystems.php
```php
'r2' => [
    'driver'                  => 's3',
    'key'                     => env('AWS_ACCESS_KEY_ID'),
    'secret'                  => env('AWS_SECRET_ACCESS_KEY'),
    'region'                  => env('AWS_DEFAULT_REGION', 'auto'),
    'bucket'                  => env('AWS_BUCKET'),
    'url'                     => env('AWS_URL'),
    'endpoint'                => env('AWS_ENDPOINT'),
    'use_path_style_endpoint' => env('AWS_USE_PATH_STYLE_ENDPOINT', true),
    'visibility'              => 'public',
],
```

### Variáveis de ambiente R2
```env
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_DEFAULT_REGION=auto
AWS_BUCKET=
AWS_ENDPOINT=https://{account_id}.r2.cloudflarestorage.com
AWS_URL=https://pub-{hash}.r2.dev
AWS_USE_PATH_STYLE_ENDPOINT=true
```

---

## Mensagem padrão WhatsApp

Quando cliente clica em "Comprar via WhatsApp":

```
Olá! Tenho interesse no produto:

*{nome_do_produto}*
Preço: R$ {preco}

{url_do_produto}

Poderia me dar mais informações?
```

### Geração do link
```php
$texto = urlencode("Olá! Tenho interesse no produto:\n\n*{$produto->name}*\nPreço: R$ {$produto->price}\n\n{$urlDoProduto}\n\nPoderia me dar mais informações?");
$link = "https://wa.me/{$tenant->whatsapp}?text={$texto}";
```
