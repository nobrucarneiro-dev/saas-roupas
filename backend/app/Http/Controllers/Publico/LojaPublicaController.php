<?php

namespace App\Http\Controllers\Publico;

use App\Http\Controllers\Controller;
use App\Http\Resources\TenantResource;
use App\Models\Tenant;
use Illuminate\Http\JsonResponse;

class LojaPublicaController extends Controller
{
    public function show(string $slug): JsonResponse
    {
        $tenant = Tenant::with('activeSubscription')
            ->where('slug', $slug)
            ->first();

        if (! $tenant || ! $tenant->isActive()) {
            return response()->json([
                'data'    => null,
                'message' => 'Loja não encontrada.',
                'status'  => 404,
            ], 404);
        }

        return response()->json([
            'data'    => TenantResource::make($tenant),
            'message' => 'Loja encontrada.',
            'status'  => 200,
        ]);
    }
}
