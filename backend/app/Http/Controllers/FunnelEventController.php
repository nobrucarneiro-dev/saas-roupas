<?php

namespace App\Http\Controllers;

use App\Http\Requests\Publico\StoreFunnelEventRequest;
use App\Jobs\RegisterFunnelEvent;
use App\Models\Product;
use App\Models\Tenant;
use Illuminate\Http\JsonResponse;

class FunnelEventController extends Controller
{
    public function store(StoreFunnelEventRequest $request, string $slug): JsonResponse
    {
        $tenant = Tenant::query()
            ->where('slug', $slug)
            ->where('active', true)
            ->firstOrFail();
        $data = $request->validated();

        if (isset($data['product_id'])) {
            $productExists = Product::query()
                ->whereKey($data['product_id'])
                ->where('tenant_id', $tenant->id)
                ->where('active', true)
                ->exists();

            abort_unless($productExists, 404, 'Produto não encontrado.');
        }

        RegisterFunnelEvent::dispatch(
            $data['event_id'],
            $tenant->id,
            $data['event'],
            $data['product_id'] ?? null,
            $data['source'] ?? null,
            $data['visitor_id'] ?? null,
        );

        return response()->json([
            'data' => null,
            'message' => 'Evento recebido.',
            'status' => 202,
        ], 202);
    }
}
