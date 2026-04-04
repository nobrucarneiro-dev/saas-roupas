<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        if (! $user) {
            return response()->json([
                'data'    => null,
                'message' => 'Não autenticado.',
                'status'  => 401,
            ], 401);
        }

        if (! $user->hasRole(...$roles)) {
            return response()->json([
                'data'    => null,
                'message' => 'Acesso não autorizado.',
                'status'  => 403,
            ], 403);
        }

        return $next($request);
    }
}
