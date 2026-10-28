<?php

namespace App\Http\Middleware;

use App\Models\Customer;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureAuthenticatedCustomer
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! (auth('customer')->user() instanceof Customer)) {
            return response()->json([
                'message' => 'Acesso restrito a clientes.',
                'status'  => 401,
            ], 401);
        }

        return $next($request);
    }
}
