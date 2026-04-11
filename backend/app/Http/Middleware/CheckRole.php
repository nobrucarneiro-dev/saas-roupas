<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        if (! auth()->check()) {
            return response()->json(['message' => 'Não autenticado.'], 401);
        }

        $allowedRoles = count($roles) === 1
            ? array_map('trim', explode(',', $roles[0]))
            : $roles;

        if (! in_array(auth()->user()->role, $allowedRoles, true)) {
            return response()->json(['message' => 'Acesso não autorizado.'], 403);
        }

        return $next($request);
    }
}
