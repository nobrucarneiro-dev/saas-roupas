<?php

namespace App\Http\Controllers\Painel;

use App\Http\Controllers\Controller;
use App\Http\Resources\SubscriptionResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AssinaturaController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $request->user()->loadMissing('tenant.activeSubscription');

        return response()->json([
            'data'    => SubscriptionResource::make($request->user()->tenant?->activeSubscription),
            'message' => 'Assinatura carregada com sucesso.',
            'status'  => 200,
        ]);
    }
}
