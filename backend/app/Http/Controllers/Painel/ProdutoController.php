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
use Illuminate\Support\Str;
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

        $produtos = Product::active()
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

    public function show(string $id): JsonResponse
    {
        $produto = Product::findOrFail($id);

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

        $produto = Product::create([
            'tenant_id'   => $tenantId,
            'name'        => $request->input('name'),
            'slug'        => $slug,
            'price'       => $request->input('price'),
            'description' => $request->input('description'),
            'images'      => $this->uploadImages($request, $request->user()->tenant->slug),
            'sizes'       => $request->input('sizes', []),
            'stock'       => $request->input('stock', 0),
            'active'      => $active,
        ]);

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

        $dados = $request->only(['name', 'price', 'description', 'sizes', 'stock', 'active']);

        if (isset($dados['name']) && $dados['name'] !== $produto->name) {
            $dados['slug'] = $this->gerarSlugUnico($dados['name'], $tenantId, $produto->id);
        }

        if ($request->hasFile('images')) {
            foreach ($produto->images ?? [] as $url) {
                $this->deletarImagemR2($url);
            }

            $dados['images'] = $this->uploadImages($request, $request->user()->tenant->slug);
        }

        $produto->update($dados);

        return response()->json([
            'data'    => ProductResource::make($produto->fresh()),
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
