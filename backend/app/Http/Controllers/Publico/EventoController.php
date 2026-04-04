<?php

namespace App\Http\Controllers\Publico;

use App\Http\Controllers\Controller;
use App\Http\Requests\Publico\StoreEventoRequest;
use App\Jobs\RegistrarEventoJob;
use App\Models\Product;
use App\Models\Tenant;
use Illuminate\Http\JsonResponse;

class EventoController extends Controller
{
    public function store(StoreEventoRequest $request, string $slug): JsonResponse
    {
        $tenant = Tenant::where('slug', $slug)->first();

        if (! $tenant || ! $tenant->isActive()) {
            return response()->json([
                'data'    => null,
                'message' => 'Loja não encontrada.',
                'status'  => 404,
            ], 404);
        }

        $product = Product::where('tenant_id', $tenant->id)
            ->where('id', $request->product_id)
            ->where('active', true)
            ->first();

        if (! $product) {
            return response()->json([
                'data'    => null,
                'message' => 'Produto não encontrado.',
                'status'  => 404,
            ], 404);
        }

        RegistrarEventoJob::dispatch($tenant->id, $product->id, $request->action);

        return response()->json([
            'data'    => null,
            'message' => 'Evento registrado.',
            'status'  => 202,
        ], 202);
    }
}
