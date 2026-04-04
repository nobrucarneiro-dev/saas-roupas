<?php

namespace App\Http\Controllers\Publico;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use App\Models\Tenant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CatalogoController extends Controller
{
    private function resolveTenant(string $slug): ?Tenant
    {
        $tenant = Tenant::where('slug', $slug)->first();

        if (! $tenant || ! $tenant->isActive()) {
            return null;
        }

        return $tenant;
    }

    public function index(Request $request, string $slug): JsonResponse
    {
        $tenant = $this->resolveTenant($slug);

        if (! $tenant) {
            return response()->json([
                'data'    => null,
                'message' => 'Loja não encontrada.',
                'status'  => 404,
            ], 404);
        }

        $perPage = min((int) $request->get('per_page', 12), 48);
        $perPage = max($perPage, 1);

        $query = Product::where('tenant_id', $tenant->id)
            ->where('active', true);

        $search = $request->get('search');
        if ($search && is_string($search)) {
            $termo = trim($search);
            if ($termo !== '') {
                $query->where(function ($q) use ($termo) {
                    $q->where('name', 'ilike', "%{$termo}%")
                        ->orWhere('description', 'ilike', "%{$termo}%");
                });
            }
        }

        $produtos = $query->orderBy('name')->paginate($perPage);

        return response()->json([
            'data'    => ProductResource::collection($produtos->items()),
            'meta'    => [
                'current_page' => $produtos->currentPage(),
                'last_page'    => $produtos->lastPage(),
                'per_page'     => $produtos->perPage(),
                'total'        => $produtos->total(),
            ],
            'message' => 'Catálogo carregado com sucesso.',
            'status'  => 200,
        ]);
    }

    public function show(string $slug, string $produtoSlug): JsonResponse
    {
        $tenant = $this->resolveTenant($slug);

        if (! $tenant) {
            return response()->json([
                'data'    => null,
                'message' => 'Loja não encontrada.',
                'status'  => 404,
            ], 404);
        }

        $produto = Product::where('tenant_id', $tenant->id)
            ->where('slug', $produtoSlug)
            ->where('active', true)
            ->first();

        if (! $produto) {
            return response()->json([
                'data'    => null,
                'message' => 'Produto não encontrado.',
                'status'  => 404,
            ], 404);
        }

        return response()->json([
            'data'    => ProductResource::make($produto),
            'message' => 'Produto carregado com sucesso.',
            'status'  => 200,
        ]);
    }
}
