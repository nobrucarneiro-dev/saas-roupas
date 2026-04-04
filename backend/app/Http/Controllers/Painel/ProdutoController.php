<?php

namespace App\Http\Controllers\Painel;

use App\Http\Controllers\Controller;
use App\Http\Requests\Painel\StoreProdutoRequest;
use App\Http\Requests\Painel\UpdateProdutoRequest;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ProdutoController extends Controller
{
    private const LIMITE_BASIC = 50;

    public function index(Request $request): JsonResponse
    {
        $tenantId = $request->user()->tenant_id;

        $produtos = Product::where('tenant_id', $tenantId)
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
        $tenantId = $request->user()->tenant_id;
        $produto  = Product::where('tenant_id', $tenantId)->findOrFail($id);

        return response()->json([
            'data'    => ProductResource::make($produto),
            'message' => 'Produto carregado com sucesso.',
            'status'  => 200,
        ]);
    }

    public function store(StoreProdutoRequest $request): JsonResponse
    {
        $tenantId = $request->user()->tenant_id;
        $active   = $request->boolean('active', true);

        if ($active) {
            $this->verificarLimitePlano($tenantId, $request->user());
        }

        $slug = $this->gerarSlugUnico($request->input('name'), $tenantId);

        $produto = Product::create([
            'tenant_id'   => $tenantId,
            'name'        => $request->input('name'),
            'slug'        => $slug,
            'price'       => $request->input('price'),
            'description' => $request->input('description'),
            'images'      => $request->input('images', []),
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
            $this->verificarLimitePlano($tenantId, $request->user());
        }

        $dados = $request->only(['name', 'price', 'description', 'images', 'sizes', 'stock', 'active']);

        if (isset($dados['name']) && $dados['name'] !== $produto->name) {
            $dados['slug'] = $this->gerarSlugUnico($dados['name'], $tenantId, $produto->id);
        }

        // Deletar do R2 as imagens que foram removidas
        if (array_key_exists('images', $dados)) {
            $novasUrls    = collect($dados['images'] ?? []);
            $imagensRemovidas = collect($produto->images ?? [])->filter(
                fn ($url) => ! $novasUrls->contains($url),
            );

            foreach ($imagensRemovidas as $url) {
                $this->deletarImagemR2($url);
            }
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

    // ─── Helpers ──────────────────────────────────────────────────────────────

    /**
     * Deleta uma imagem do R2 a partir de sua URL pública.
     * Extrai o path relativo removendo a base URL do bucket.
     * Falha silenciosa: não interrompe o fluxo se a imagem não existir.
     */
    private function deletarImagemR2(string $url): void
    {
        try {
            $baseUrl = rtrim(config('filesystems.disks.r2.url', ''), '/');

            if ($baseUrl && str_starts_with($url, $baseUrl)) {
                $path = ltrim(substr($url, strlen($baseUrl)), '/');
                Storage::disk('r2')->delete($path);
            }
        } catch (\Throwable) {
            // Ignora erros de deleção para não bloquear a operação principal
        }
    }

    private function verificarLimitePlano(string $tenantId, $user): void
    {
        $user->loadMissing('tenant.activeSubscription');
        $subscription = $user->tenant?->activeSubscription;

        if (! $subscription || $subscription->isPlus()) {
            return;
        }

        $totalAtivos = Product::where('tenant_id', $tenantId)
            ->where('active', true)
            ->count();

        if ($totalAtivos >= self::LIMITE_BASIC) {
            abort(403, 'Limite de ' . self::LIMITE_BASIC . ' produtos ativos atingido no plano basic. Faça upgrade para o plano plus para produtos ilimitados.');
        }
    }

    private function gerarSlugUnico(string $nome, string $tenantId, ?string $ignorarId = null): string
    {
        $base  = Str::slug($nome);
        $slug  = $base;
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
