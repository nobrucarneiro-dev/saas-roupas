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
        $customer = auth('customer')->user();
        
        if (! $customer || ! ($customer instanceof Customer)) {
            return response()->json([
                'message' => 'Acesso restrito a clientes.',
                'status'  => 403,
            ], 403);
        }

        return $next($request);
    }
}
