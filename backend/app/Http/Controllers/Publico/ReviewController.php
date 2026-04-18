<?php

namespace App\Http\Controllers\Publico;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\Review;
use App\Models\Tenant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class ReviewController extends Controller
{
    /**
     * Criar review (cliente autenticado)
     * POST /api/{slug}/reviews
     */
    public function store(Request $request, string $slug): JsonResponse
    {
        $tenant = Tenant::where('slug', $slug)->firstOrFail();

        if (!$tenant->isPlanPlus()) {
            return response()->json([
                'message' => 'Reviews disponíveis apenas no plano Plus.',
                'status' => 403,
            ], 403);
        }

        $customer = $request->user('customer');

        if (!$customer || $customer->tenant_id !== $tenant->id) {
            return response()->json([
                'message' => 'Não autorizado.',
                'status' => 403,
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'product_id' => 'nullable|uuid|exists:products,id',
            'rating' => 'required|integer|min:1|max:5',
            'comment' => 'nullable|string|max:1000',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Erro de validação.',
                'errors' => $validator->errors(),
                'status' => 422,
            ], 422);
        }

        // Verificar se já existe review
        $exists = Review::where('customer_id', $customer->id)
            ->where('product_id', $request->product_id)
            ->exists();

        if ($exists) {
            return response()->json([
                'message' => 'Você já avaliou este item.',
                'status' => 422,
            ], 422);
        }

        $review = Review::create([
            'tenant_id' => $tenant->id,
            'customer_id' => $customer->id,
            'product_id' => $request->product_id,
            'rating' => $request->rating,
            'comment' => $request->comment,
            'approved' => false,
        ]);

        return response()->json([
            'data' => $review,
            'message' => 'Avaliação enviada! Será publicada após aprovação.',
            'status' => 201,
        ], 201);
    }

    /**
     * Listar reviews aprovados da loja
     * GET /api/{slug}/reviews
     */
    public function index(string $slug): JsonResponse
    {
        $tenant = Tenant::where('slug', $slug)->firstOrFail();

        $reviews = Review::where('tenant_id', $tenant->id)
            ->approved()
            ->with(['customer:id,name', 'product:id,name'])
            ->orderBy('created_at', 'desc')
            ->paginate(20);

        return response()->json([
            'data' => $reviews->items(),
            'meta' => [
                'current_page' => $reviews->currentPage(),
                'last_page' => $reviews->lastPage(),
                'total' => $reviews->total(),
            ],
            'message' => 'Avaliações carregadas.',
            'status' => 200,
        ]);
    }

    /**
     * Listar reviews de um produto específico
     * GET /api/{slug}/produtos/{produtoSlug}/reviews
     */
    public function byProduct(string $slug, string $produtoSlug): JsonResponse
    {
        $tenant = Tenant::where('slug', $slug)->firstOrFail();
        $product = Product::where('tenant_id', $tenant->id)
            ->where('slug', $produtoSlug)
            ->firstOrFail();

        $reviews = Review::where('tenant_id', $tenant->id)
            ->where('product_id', $product->id)
            ->approved()
            ->with('customer:id,name')
            ->orderBy('created_at', 'desc')
            ->get();

        $avgRating = $reviews->avg('rating');

        return response()->json([
            'data' => $reviews,
            'meta' => [
                'average_rating' => round($avgRating, 1),
                'total_reviews' => $reviews->count(),
            ],
            'message' => 'Avaliações do produto carregadas.',
            'status' => 200,
        ]);
    }
}
