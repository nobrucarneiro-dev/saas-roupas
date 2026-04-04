<?php

namespace App\Http\Controllers\Painel;

use App\Http\Controllers\Controller;
use App\Http\Requests\Painel\UpdateLojaRequest;
use App\Http\Resources\TenantResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LojaController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $request->user()->loadMissing('tenant.activeSubscription');
        $tenant = $request->user()->tenant;

        return response()->json([
            'data'    => TenantResource::make($tenant),
            'message' => 'Dados da loja carregados com sucesso.',
            'status'  => 200,
        ]);
    }

    public function update(UpdateLojaRequest $request): JsonResponse
    {
        $tenant = $request->user()->tenant;

        $tenant->update($request->only(['name', 'whatsapp', 'instagram']));

        $tenant->load(['activeSubscription']);

        return response()->json([
            'data'    => TenantResource::make($tenant),
            'message' => 'Dados da loja atualizados com sucesso.',
            'status'  => 200,
        ]);
    }
}
