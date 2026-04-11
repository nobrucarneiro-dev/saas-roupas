<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsurePlusPlan
{
    /**
     * Verifica se o tenant do usuário autenticado possui plano Plus ativo.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        
        if (!$user || !$user->tenant) {
            return response()->json([
                'message' => 'Tenant não encontrado',
                'status' => 404,
            ], 404);
        }
        
        $subscription = $user->tenant->activeSubscription;
        
        if (!$subscription || !$subscription->isPlus()) {
            return response()->json([
                'message' => 'Este recurso está disponível apenas no plano Plus',
                'status' => 403,
            ], 403);
        }
        
        return $next($request);
    }
}
