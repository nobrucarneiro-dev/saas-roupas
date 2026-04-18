<?php

namespace App\Http\Controllers\Painel;

use App\Http\Controllers\Controller;
use App\Models\Review;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReviewModerationController extends Controller
{
    /**
     * Listar reviews (aprovados e pendentes)
     * GET /api/painel/reviews
     */
    public function index(Request $request): JsonResponse
    {
        $tenantId = $request->user()->tenant_id;
        $status = $request->query('status', 'all'); // all, pending, approved

        $query = Review::where('tenant_id', $tenantId)
            ->with(['customer:id,name,email', 'product:id,name']);

        if ($status === 'pending') {
            $query->pending();
        } elseif ($status === 'approved') {
            $query->approved();
        }

        $reviews = $query->orderBy('created_at', 'desc')->paginate(20);

        return response()->json([
            'data' => $reviews->items(),
            'meta' => [
                'current_page' => $reviews->currentPage(),
                'last_page' => $reviews->lastPage(),
                'total' => $reviews->total(),
            ],
            'message' => 'Reviews carregados.',
            'status' => 200,
        ]);
    }

    /**
     * Aprovar review
     * PUT /api/painel/reviews/{id}/aprovar
     */
    public function approve(Request $request, string $id): JsonResponse
    {
        $tenantId = $request->user()->tenant_id;
        
        $review = Review::where('tenant_id', $tenantId)->findOrFail($id);
        $review->update(['approved' => true]);

        return response()->json([
            'data' => $review->fresh(),
            'message' => 'Review aprovado.',
            'status' => 200,
        ]);
    }

    /**
     * Deletar review
     * DELETE /api/painel/reviews/{id}
     */
    public function destroy(Request $request, string $id): JsonResponse
    {
        $tenantId = $request->user()->tenant_id;
        
        $review = Review::where('tenant_id', $tenantId)->findOrFail($id);
        $review->delete();

        return response()->json([
            'message' => 'Review removido.',
            'status' => 200,
        ]);
    }
}
