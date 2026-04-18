<?php

namespace App\Http\Controllers;

use App\Models\Tenant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class CheckoutController extends Controller
{
    /**
     * Cria uma preferência de pagamento no Mercado Pago
     * Apenas para tenants com plano PLUS
     */
    public function criarPreferencia(Request $request, string $slug): JsonResponse
    {
        // Buscar tenant com plano plus
        $tenant = Tenant::where('slug', $slug)
            ->whereHas('subscription', fn($q) => $q->where('plan', 'plus')->where('status', 'active'))
            ->firstOrFail();

        // Validar payload
        $validated = $request->validate([
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|uuid',
            'items.*.product_name' => 'required|string|max:255',
            'items.*.price' => 'required|numeric|min:0.01',
            'items.*.quantity' => 'required|integer|min:1',
            'customer_name' => 'nullable|string|max:255',
            'customer_phone' => 'nullable|string|max:20',
            'customer_email' => 'nullable|email|max:255',
        ]);

        // Verificar se Mercado Pago está configurado
        $accessToken = config('services.mercadopago.access_token');

        if (!$accessToken) {
            return response()->json([
                'message' => 'Pagamento online não configurado para esta loja.',
                'status' => 'error',
            ], 503);
        }

        // Preparar itens para o Mercado Pago
        $items = collect($validated['items'])->map(function ($item) {
            return [
                'title' => $item['product_name'],
                'quantity' => (int) $item['quantity'],
                'unit_price' => (float) $item['price'],
                'currency_id' => 'BRL',
            ];
        })->toArray();

        // URLs de retorno
        $frontendUrl = config('app.frontend_url', 'https://feirafy.com.br');
        
        // Montar payload do Mercado Pago
        $payload = [
            'items' => $items,
            'back_urls' => [
                'success' => "{$frontendUrl}/{$slug}/checkout/sucesso",
                'failure' => "{$frontendUrl}/{$slug}/checkout/erro",
                'pending' => "{$frontendUrl}/{$slug}/checkout/pendente",
            ],
            'auto_return' => 'approved',
            'external_reference' => $tenant->id,
            'statement_descriptor' => substr($tenant->name, 0, 22),
        ];

        // Adicionar dados do cliente se fornecidos
        if (!empty($validated['customer_name']) || !empty($validated['customer_email'])) {
            $payer = [];
            
            if (!empty($validated['customer_name'])) {
                $payer['name'] = $validated['customer_name'];
            }
            
            if (!empty($validated['customer_email'])) {
                $payer['email'] = $validated['customer_email'];
            }
            
            if (!empty($validated['customer_phone'])) {
                $payer['phone'] = [
                    'number' => preg_replace('/\D/', '', $validated['customer_phone']),
                ];
            }
            
            $payload['payer'] = $payer;
        }

        // Fazer request para API do Mercado Pago
        try {
            $response = Http::withToken($accessToken)
                ->timeout(30)
                ->post('https://api.mercadopago.com/checkout/preferences', $payload);

            if ($response->failed()) {
                Log::error('Erro ao criar preferência Mercado Pago', [
                    'tenant_id' => $tenant->id,
                    'status' => $response->status(),
                    'body' => $response->body(),
                ]);

                return response()->json([
                    'message' => 'Erro ao criar preferência de pagamento. Tente novamente.',
                    'status' => 'error',
                ], 502);
            }

            $data = $response->json();

            return response()->json([
                'data' => [
                    'init_point' => $data['init_point'] ?? null,
                    'sandbox_init_point' => $data['sandbox_init_point'] ?? null,
                    'preference_id' => $data['id'] ?? null,
                ],
                'message' => 'Preferência criada com sucesso.',
                'status' => 'success',
            ]);

        } catch (\Exception $e) {
            Log::error('Exceção ao criar preferência Mercado Pago', [
                'tenant_id' => $tenant->id,
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'message' => 'Erro ao processar pagamento. Tente novamente mais tarde.',
                'status' => 'error',
            ], 500);
        }
    }
}
