<?php

namespace App\Http\Controllers\Painel;

use App\Http\Controllers\Controller;
use App\Http\Requests\Painel\StoreProdutoRequest;
use App\Http\Requests\Painel\UpdateProdutoRequest;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use App\Models\ProductVariant;
use Intervention\Image\Drivers\Gd\Driver;
use Intervention\Image\ImageManager;
use Symfony\Component\HttpKernel\Exception\HttpException;

class ProdutoController extends Controller
{
    private const LIMITE_BASIC = 50;
    private const QUALITY_WEBP = 85;

    public function index(Request $request): JsonResponse
    {
        $tenantId = $request->user()->tenant_id;

        $produtos = Product::active()->with('variants')
            ->where('tenant_id', $tenantId)
            ->orderBy('created_at', 'desc')
            ->paginate(20);

        return response()->json([
            'data'    => ProductResource::collection($produtos->items()),
            'meta'    => [
                'current_page' => $produtos->currentPage(),
                'last_page'    => $produtos->lastPage(),
                'per_page'     => $produtos->perPage(),
                'total'        => $produtos->total(),
            ],
            'message' => 'Produtos carregados com sucesso.',
            'status'  => 200,
        ]);
    }

    public function show(Request $request, string $id): JsonResponse
    {
        $produto = Product::with('variants')->where('tenant_id', $request->user()->tenant_id)
            ->findOrFail($id);

        return response()->json([
            'data'    => ProductResource::make($produto),
            'message' => 'Produto carregado com sucesso.',
            'status'  => 200,
        ]);
    }

    public function store(StoreProdutoRequest $request): JsonResponse
    {
        $tenantId = $request->user()->tenant_id;
        $active = $request->boolean('active', true);

        if ($active) {
            $this->verificarLimitePlano($request->user());
        }

        $slug = $this->gerarSlugUnico($request->input('name'), $tenantId);

        $inventoryType = $request->input('inventory_type', 'simple');
        $variants = $this->normalizeVariants($request->input('variants', []));
        $this->ensureVariants($inventoryType, $variants);
        $images = array_values($request->input('images', []));

        $produto = DB::transaction(function () use ($tenantId, $request, $slug, $active, $inventoryType, $variants, $images) {
            $produto = Product::create([
                'tenant_id'   => $tenantId,
                'name'        => $request->input('name'),
                'slug'        => $slug,
                'price'       => $request->input('price'),
                'description' => $request->input('description'),
                'images'      => $images,
                'sizes'       => $inventoryType === 'variants'
                    ? collect($variants)->pluck('size')->filter()->unique()->values()->all()
                    : $request->input('sizes', []),
                'inventory_type' => $inventoryType,
                'sku'         => $this->nullableTrimmed($request->input('sku')),
                'barcode'     => $this->nullableTrimmed($request->input('barcode')),
                'category'    => $this->nullableTrimmed($request->input('category')),
                'attributes'  => $this->normalizeAttributes($request->input('attributes', [])),
                'made_to_order' => $request->boolean('made_to_order'),
                'production_days' => $request->boolean('made_to_order') ? $request->integer('production_days') : null,
                'stock'       => $this->stockFor($inventoryType, $request->input('stock'), $variants, true),
                'active'      => $active,
            ]);

            $this->syncVariants($produto, $variants, $inventoryType);
            return $produto->load('variants');
        });

        return response()->json([
            'data'    => ProductResource::make($produto),
            'message' => 'Produto criado com sucesso.',
            'status'  => 201,
        ], 201);
    }

    public function update(UpdateProdutoRequest $request, string $id): JsonResponse
    {
        $tenantId = $request->user()->tenant_id;

        $produto = Product::where('tenant_id', $tenantId)->findOrFail($id);

        $estaAtivando = $request->has('active')
            && $request->boolean('active') === true
            && $produto->active === false;

        if ($estaAtivando) {
            $this->verificarLimitePlano($request->user());
        }

        $inventoryType = $request->input('inventory_type', $produto->inventory_type ?? 'simple');
        $variants = $this->normalizeVariants($request->input('variants', $produto->variants()->get()->toArray()));
        $this->ensureVariants($inventoryType, $variants);
        $dados = $request->only([
            'name', 'price', 'description', 'sizes', 'stock', 'active', 'sku', 'barcode',
            'category', 'attributes', 'made_to_order', 'production_days',
        ]);
        foreach (['sku', 'barcode', 'category'] as $optionalField) {
            if (array_key_exists($optionalField, $dados)) {
                $dados[$optionalField] = $this->nullableTrimmed($dados[$optionalField]);
            }
        }
        if (array_key_exists('attributes', $dados)) {
            $dados['attributes'] = $this->normalizeAttributes($dados['attributes'] ?? []);
        }
        if (array_key_exists('made_to_order', $dados)) {
            $dados['made_to_order'] = $request->boolean('made_to_order');
            if (! $dados['made_to_order']) {
                $dados['production_days'] = null;
            }
        }
        $dados['inventory_type'] = $inventoryType;
        if ($inventoryType === 'variants') {
            $dados['sizes'] = collect($variants)->pluck('size')->filter()->unique()->values()->all();
            $dados['stock'] = $this->stockFor($inventoryType, null, $variants, false);
        } elseif ($inventoryType === 'unique') {
            $dados['sizes'] = [];
            $dados['stock'] = $this->stockFor($inventoryType, $request->input('stock', $produto->stock), [], false);
        }

        if (isset($dados['name']) && $dados['name'] !== $produto->name) {
            $dados['slug'] = $this->gerarSlugUnico($dados['name'], $tenantId, $produto->id);
        }

        if ($request->has('images')) {
            $novasImagens = array_values($request->input('images', []));
            foreach (array_diff($produto->images ?? [], $novasImagens) as $url) {
                $this->deletarImagemR2($url);
            }
            $dados['images'] = $novasImagens;
        }

        DB::transaction(function () use ($produto, $dados, $variants, $inventoryType) {
            $produto->update($dados);
            $this->syncVariants($produto, $variants, $inventoryType);
        });

        return response()->json([
            'data'    => ProductResource::make($produto->fresh()->load('variants')),
            'message' => 'Produto atualizado com sucesso.',
            'status'  => 200,
        ]);
    }

    public function destroy(Request $request, string $id): JsonResponse
    {
        $tenantId = $request->user()->tenant_id;

        $produto = Product::where('tenant_id', $tenantId)->findOrFail($id);

        foreach ($produto->images ?? [] as $url) {
            $this->deletarImagemR2($url);
        }

        $produto->delete();

        return response()->json([
            'data'    => null,
            'message' => 'Produto removido com sucesso.',
            'status'  => 200,
        ]);
    }

    public function duplicate(Request $request, string $id): JsonResponse
    {
        $tenantId = $request->user()->tenant_id;
        $this->verificarLimitePlano($request->user());
        $source = Product::with('variants')->where('tenant_id', $tenantId)->findOrFail($id);

        $copy = DB::transaction(function () use ($source, $tenantId) {
            $copy = Product::create([
                'tenant_id' => $tenantId,
                'name' => $source->name.' — cópia',
                'slug' => $this->gerarSlugUnico($source->name.' cópia', $tenantId),
                'price' => $source->price,
                'description' => $source->description,
                'images' => $source->images,
                'sizes' => $source->sizes,
                'inventory_type' => $source->inventory_type,
                'sku' => null,
                'barcode' => null,
                'category' => $source->category,
                'attributes' => $source->attributes,
                'made_to_order' => $source->made_to_order,
                'production_days' => $source->production_days,
                'stock' => 0,
                'active' => false,
            ]);

            foreach ($source->variants as $variant) {
                $copy->variants()->create([
                    'tenant_id' => $tenantId,
                    'size' => $variant->size,
                    'color' => $variant->color,
                    'variant_key' => $variant->variant_key,
                    'stock' => 0,
                    'active' => true,
                ]);
            }

            return $copy->load('variants');
        });

        return response()->json([
            'data' => ProductResource::make($copy),
            'message' => 'Produto duplicado. Revise o estoque e publique quando estiver pronto.',
            'status' => 201,
        ], 201);
    }

    public function restock(Request $request, string $id): JsonResponse
    {
        $validated = $request->validate([
            'amount' => ['nullable', 'integer', 'min:1', 'max:9999'],
            'variant_id' => ['nullable', 'uuid'],
        ]);
        $amount = (int) ($validated['amount'] ?? 1);

        $product = DB::transaction(function () use ($request, $id, $validated, $amount) {
            $product = Product::query()
                ->where('tenant_id', $request->user()->tenant_id)
                ->whereKey($id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($product->inventory_type === 'variants') {
                $variant = $product->variants()->whereKey($validated['variant_id'] ?? null)->lockForUpdate()->first();
                if (! $variant) {
                    throw ValidationException::withMessages(['variant_id' => 'Selecione a variação que será reposta.']);
                }
                $variant->increment('stock', $amount);
                $product->increment('stock', $amount);
            } elseif ($product->inventory_type === 'unique') {
                $product->update(['stock' => 1]);
            } else {
                $product->increment('stock', $amount);
            }

            return $product->fresh()->load('variants');
        });

        return response()->json([
            'data' => ProductResource::make($product),
            'message' => 'Estoque reposto com sucesso.',
            'status' => 200,
        ]);
    }

    private function uploadImages(Request $request, string $tenantSlug): array
    {
        $arquivos = $request->file('images', []);

        if (! is_array($arquivos) || count($arquivos) === 0) {
            return [];
        }

        $manager = new ImageManager(new Driver());
        $urls = [];

        foreach ($arquivos as $arquivo) {
            $uuid = Str::uuid()->toString();
            $path = "tenants/{$tenantSlug}/produtos/{$uuid}.webp";
            $imagem = $manager->read($arquivo->getRealPath());
            $webpData = $imagem->toWebp(self::QUALITY_WEBP);

            Storage::disk('r2')->put($path, $webpData->toString(), 'public');
            $urls[] = Storage::disk('r2')->url($path);
        }

        return $urls;
    }

    private function deletarImagemR2(string $url): void
    {
        try {
            $baseUrl = rtrim(config('filesystems.disks.r2.url', ''), '/');

            if ($baseUrl && str_starts_with($url, $baseUrl)) {
                $path = ltrim(substr($url, strlen($baseUrl)), '/');

                if ($path !== '') {
                    Storage::disk('r2')->delete($path);
                }
            }
        } catch (\Throwable) {
            // Ignora erros de deleção para não bloquear a operação principal.
        }
    }

    private function verificarLimitePlano(User $user): void
    {
        $user->loadMissing('tenant.activeSubscription');
        $subscription = $user->tenant?->activeSubscription;

        if (! $subscription || $subscription->isPlus()) {
            return;
        }

        $totalAtivos = Product::where('tenant_id', $user->tenant_id)
            ->where('active', true)
            ->count();

        if ($subscription->isBasic() && $totalAtivos >= self::LIMITE_BASIC) {
            throw new HttpException(422, 'Limite do plano atingido');
        }
    }

    private function normalizeVariants(array $variants): array
    {
        $normalized = collect($variants)->map(function (array $variant) {
            $size = trim((string) ($variant['size'] ?? '')) ?: null;
            $color = trim((string) ($variant['color'] ?? '')) ?: null;

            if (! $size && ! $color) {
                throw ValidationException::withMessages([
                    'variants' => 'Cada variação precisa ter tamanho, cor ou ambos.',
                ]);
            }

            return [
                'size' => $size,
                'color' => $color,
                'stock' => max(0, (int) ($variant['stock'] ?? 0)),
                'variant_key' => ProductVariant::makeKey($size, $color),
            ];
        })->values();

        if ($normalized->pluck('variant_key')->duplicates()->isNotEmpty()) {
            throw ValidationException::withMessages([
                'variants' => 'Não repita a mesma combinação de tamanho e cor.',
            ]);
        }

        return $normalized->all();
    }

    private function normalizeAttributes(array $attributes): array
    {
        return collect($attributes)
            ->map(fn ($value) => is_string($value) ? trim($value) : $value)
            ->reject(fn ($value) => $value === null || $value === '')
            ->all();
    }

    private function nullableTrimmed(mixed $value): ?string
    {
        $normalized = trim((string) ($value ?? ''));

        return $normalized === '' ? null : $normalized;
    }

    private function stockFor(string $inventoryType, mixed $stock, array $variants, bool $creating): int
    {
        return match ($inventoryType) {
            'variants' => (int) collect($variants)->sum('stock'),
            'unique' => min(1, max(0, (int) ($stock ?? ($creating ? 1 : 0)))),
            default => max(0, (int) ($stock ?? 0)),
        };
    }

    private function ensureVariants(string $inventoryType, array $variants): void
    {
        if ($inventoryType === 'variants' && $variants === []) {
            throw ValidationException::withMessages([
                'variants' => 'Adicione ao menos uma variação.',
            ]);
        }
    }

    private function syncVariants(Product $product, array $variants, string $inventoryType): void
    {
        if ($inventoryType !== 'variants') {
            $product->variants()->delete();
            return;
        }

        $keys = collect($variants)->pluck('variant_key')->all();
        $product->variants()->whereNotIn('variant_key', $keys)->delete();

        foreach ($variants as $variant) {
            $product->variants()->updateOrCreate(
                ['variant_key' => $variant['variant_key']],
                [
                    'tenant_id' => $product->tenant_id,
                    'size' => $variant['size'],
                    'color' => $variant['color'],
                    'stock' => $variant['stock'],
                    'active' => true,
                ]
            );
        }
    }

    private function gerarSlugUnico(string $nome, string $tenantId, ?string $ignorarId = null): string
    {
        $base = Str::slug($nome);
        $slug = $base;
        $count = 2;

        while (true) {
            $query = Product::where('tenant_id', $tenantId)->where('slug', $slug);

            if ($ignorarId) {
                $query->where('id', '!=', $ignorarId);
            }

            if (! $query->exists()) {
                break;
            }

            $slug = $base . '-' . $count;
            $count++;
        }

        return $slug;
    }
}
