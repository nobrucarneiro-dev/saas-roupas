<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\Payment;
use App\Models\Product;
use App\Models\Tenant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class CheckoutController extends Controller
{
    /**
     * Persiste Order + OrderItems + Payment, então cria preferência no Mercado Pago.
     * Requer middleware 'customer' (Customer autenticado) e plano Plus ativo no tenant.
     *
     * POST /api/{slug}/checkout/criar-preferencia
     */
    public function criarPreferencia(Request $request, string $slug): JsonResponse
    {
        $customer = auth('customer')->user();
        
        if (!$customer) {
            Log::warning('Tentativa de checkout sem autenticação', ['slug' => $slug]);
            return response()->json([
                'message' => 'Você precisa estar logado para finalizar a compra.',
                'status'  => 'error',
            ], 401);
        }

        $tenant = Tenant::where('slug', $slug)->first();
        
        if (!$tenant) {
            return response()->json([
                'message' => 'Loja não encontrada.',
                'status'  => 'error',
            ], 404);
        }
        
        // Verificar se o tenant tem subscription Plus ativa
        $hasActivePlusSubscription = $tenant->subscription()
            ->where('plan', 'plus')
            ->where('status', 'active')
            ->exists();
            
        if (!$hasActivePlusSubscription) {
            Log::warning('Tentativa de checkout sem plano Plus', [
                'slug' => $slug,
                'tenant_id' => $tenant->id,
            ]);
            return response()->json([
                'message' => 'Checkout disponível apenas para lojas com plano Plus ativo.',
                'status'  => 'error',
            ], 403);
        }

        $validated = $request->validate([
            'items'              => 'required|array|min:1',
            'items.*.product_id' => 'required|uuid',
            'items.*.quantity'   => 'required|integer|min:1',
            
            // Dados de frete
            'shipping_method' => 'nullable|string',
            'shipping_service' => 'nullable|string',
            'shipping_cost' => 'nullable|numeric|min:0',
            'shipping_delivery_days' => 'nullable|integer',
            'shipping_company' => 'nullable|string',
            
            // Endereço de entrega
            'shipping_cep' => 'required|string|min:8|max:9',
            'shipping_rua' => 'required|string|max:255',
            'shipping_numero' => 'required|string|max:50',
            'shipping_complemento' => 'nullable|string|max:255',
            'shipping_bairro' => 'required|string|max:100',
            'shipping_cidade' => 'required|string|max:100',
            'shipping_estado' => 'required|string|size:2',
        ]);

        $productIds = collect($validated['items'])->pluck('product_id')->unique()->values();

        $products = Product::where('tenant_id', $tenant->id)
            ->where('active', true)
            ->whereIn('id', $productIds)
            ->get()
            ->keyBy('id');

        if ($products->count() !== $productIds->count()) {
            return response()->json([
                'message' => 'Um ou mais produtos não foram encontrados ou estão inativos.',
                'status'  => 422,
            ], 422);
        }

        // Validar estoque antes de criar pedido
        foreach ($validated['items'] as $item) {
            $product = $products->get($item['product_id']);
            if ($product->stock < $item['quantity']) {
                return response()->json([
                    'message' => "O produto \"{$product->name}\" não possui estoque suficiente. Disponível: {$product->stock}.",
                    'status'  => 422,
                ], 422);
            }
        }

        $accessToken = config('services.mercadopago.access_token');
        if (! $accessToken) {
            Log::error('Access token do Mercado Pago não configurado', [
                'slug' => $slug,
                'tenant_id' => $tenant->id,
            ]);
            return response()->json([
                'message' => 'Pagamento online não configurado para esta loja. Entre em contato com o suporte.',
                'status'  => 'error',
            ], 503);
        }
        
        // Verificar se é token de teste vs produção
        $isTestToken = str_starts_with($accessToken, 'TEST-');
        $isProductionToken = str_starts_with($accessToken, 'APP_USR-');
        
        if (!$isTestToken && !$isProductionToken) {
            Log::error('Access token do Mercado Pago com formato inválido', [
                'slug' => $slug,
                'tenant_id' => $tenant->id,
                'token_prefix' => substr($accessToken, 0, 10),
            ]);
            return response()->json([
                'message' => 'Configuração de pagamento inválida. Entre em contato com o suporte.',
                'status'  => 'error',
            ], 503);
        }
        
        Log::info('Iniciando checkout', [
            'tenant_id' => $tenant->id,
            'customer_id' => $customer->id,
            'is_test_mode' => $isTestToken,
            'items_count' => count($validated['items']),
        ]);

        // Persiste tudo antes de chamar o Mercado Pago
        $order = DB::transaction(function () use ($tenant, $customer, $validated, $products) {
            $subtotal = 0.0;

            $order = Order::create([
                'tenant_id'      => $tenant->id,
                'customer_id'    => $customer->id,
                'customer_name'  => $customer->name,
                'customer_phone' => $customer->phone ?? '',
                'status'         => 'new',
                'total'          => 0,
                
                // Dados de frete
                'shipping_method' => $validated['shipping_method'] ?? null,
                'shipping_service' => $validated['shipping_service'] ?? null,
                'shipping_cost' => $validated['shipping_cost'] ?? 0,
                'shipping_delivery_days' => $validated['shipping_delivery_days'] ?? null,
                'shipping_company' => $validated['shipping_company'] ?? null,
                
                // Endereço de entrega
                'shipping_cep' => $validated['shipping_cep'],
                'shipping_rua' => $validated['shipping_rua'],
                'shipping_numero' => $validated['shipping_numero'],
                'shipping_complemento' => $validated['shipping_complemento'] ?? null,
                'shipping_bairro' => $validated['shipping_bairro'],
                'shipping_cidade' => $validated['shipping_cidade'],
                'shipping_estado' => strtoupper($validated['shipping_estado']),
            ]);

            foreach ($validated['items'] as $item) {
                $product = $products->get($item['product_id']);
                $subtotal  += (float) $product->price * (int) $item['quantity'];

                $order->items()->create([
                    'product_id'   => $product->id,
                    'product_name' => $product->name,
                    'price'        => $product->price,
                    'quantity'     => (int) $item['quantity'],
                ]);

                // Decrementar estoque
                $product->decrement('stock', (int) $item['quantity']);
            }

            $shippingCost = (float) ($validated['shipping_cost'] ?? 0);
            
            // Garantir que o shipping_cost não seja negativo
            if ($shippingCost < 0) {
                $shippingCost = 0;
            }
            
            $total = $subtotal + $shippingCost;
            
            // Mercado Pago não aceita valores zerados ou negativos
            if ($total <= 0) {
                throw new \Exception('O total do pedido deve ser maior que zero.');
            }

            $order->update(['total' => $total]);

            Payment::create([
                'order_id' => $order->id,
                'status'   => 'pending',
                'amount'   => $total,
            ]);

            return $order->fresh();
        });

        $mpItems = collect($validated['items'])->map(function ($item) use ($products) {
            $product = $products->get($item['product_id']);
            $unitPrice = (float) $product->price;
            
            // Mercado Pago requer preço unitário mínimo
            if ($unitPrice <= 0) {
                throw new \Exception("O produto \"{$product->name}\" tem preço inválido.");
            }
            
            return [
                'title'       => $product->name,
                'quantity'    => (int) $item['quantity'],
                'unit_price'  => $unitPrice,
                'currency_id' => 'BRL',
            ];
        })->toArray();
        
        if (empty($mpItems)) {
            Log::error('Nenhum item válido para criar preferência', [
                'tenant_id' => $tenant->id,
                'order_id' => $order->id,
            ]);
            return response()->json([
                'message' => 'Nenhum item válido no carrinho.',
                'status'  => 'error',
            ], 422);
        }

        $frontendUrl = config('app.frontend_url') ?? config('app.public_url') ?? config('app.url');
        
        if (!$frontendUrl) {
            Log::error('URL do frontend não configurada', [
                'slug' => $slug,
                'tenant_id' => $tenant->id,
            ]);
            return response()->json([
                'message' => 'Erro de configuração do sistema. Entre em contato com o suporte.',
                'status'  => 'error',
            ], 500);
        }

        $payload = [
            'items'              => $mpItems,
            'back_urls'          => [
                'success' => "{$frontendUrl}/{$slug}/checkout/sucesso?order_id={$order->id}",
                'failure' => "{$frontendUrl}/{$slug}/checkout/erro?order_id={$order->id}",
                'pending' => "{$frontendUrl}/{$slug}/checkout/pendente?order_id={$order->id}",
            ],
            'auto_return'        => 'approved',
            'external_reference' => (string) $order->id,
            'statement_descriptor' => substr($tenant->name, 0, 22),
            'expires'            => false,
            'binary_mode'        => false,
            'payer'              => [
                'name'  => substr($customer->name, 0, 255),
                'email' => strtolower(trim($customer->email)),
            ],
        ];
        
        // Validar e-mail
        if (!filter_var($customer->email, FILTER_VALIDATE_EMAIL)) {
            Log::error('E-mail do cliente inválido', [
                'tenant_id' => $tenant->id,
                'customer_email' => $customer->email,
            ]);
            return response()->json([
                'message' => 'E-mail do cliente inválido. Atualize seu cadastro.',
                'status'  => 'error',
            ], 422);
        }
        
        // Adicionar CPF se disponível (ajuda a evitar bloqueios de política)
        if (!empty($customer->cpf)) {
            $cpfLimpo = preg_replace('/\D/', '', $customer->cpf);
            if (strlen($cpfLimpo) === 11) {
                $payload['payer']['identification'] = [
                    'type' => 'CPF',
                    'number' => $cpfLimpo,
                ];
            }
        }

        if ($customer->phone) {
            $phoneNumber = preg_replace('/\D/', '', $customer->phone);
            
            // Mercado Pago exige área code e número separados
            if (strlen($phoneNumber) >= 10) {
                $areaCode = substr($phoneNumber, 0, 2);
                $number = substr($phoneNumber, 2);
                
                $payload['payer']['phone'] = [
                    'area_code' => $areaCode,
                    'number' => $number,
                ];
            }
        }
        
        // Adicionar endereço do comprador para evitar bloqueios de política
        if (!empty($validated['shipping_cep']) && !empty($validated['shipping_rua'])) {
            $payload['payer']['address'] = [
                'zip_code' => preg_replace('/\D/', '', $validated['shipping_cep']),
                'street_name' => $validated['shipping_rua'],
                'street_number' => $validated['shipping_numero'],
            ];
            
            if (!empty($validated['shipping_cidade'])) {
                $payload['payer']['address']['city'] = $validated['shipping_cidade'];
            }
            
            if (!empty($validated['shipping_estado'])) {
                $payload['payer']['address']['federal_unit'] = strtoupper($validated['shipping_estado']);
            }
        }
        
        // Adicionar informações de envio no nível superior
        if (!empty($validated['shipping_cost'])) {
            $payload['shipments'] = [
                'cost' => (float) $validated['shipping_cost'],
                'mode' => 'not_specified',
            ];
            
            if (!empty($validated['shipping_rua'])) {
                $payload['shipments']['receiver_address'] = [
                    'zip_code' => preg_replace('/\D/', '', $validated['shipping_cep']),
                    'street_name' => $validated['shipping_rua'],
                    'street_number' => $validated['shipping_numero'],
                    'city_name' => $validated['shipping_cidade'],
                    'state_name' => strtoupper($validated['shipping_estado']),
                ];
                
                if (!empty($validated['shipping_bairro'])) {
                    $payload['shipments']['receiver_address']['neighborhood'] = $validated['shipping_bairro'];
                }
                
                if (!empty($validated['shipping_complemento'])) {
                    $payload['shipments']['receiver_address']['apartment'] = $validated['shipping_complemento'];
                }
            }
        }
        
        // Adicionar notification_url para webhooks
        $payload['notification_url'] = "{$frontendUrl}/api/webhooks/mercadopago";

        try {
            Log::info('Criando preferência Mercado Pago', [
                'tenant_id' => $tenant->id,
                'order_id' => $order->id,
                'customer_email' => $customer->email,
                'total' => $order->total,
                'is_test_mode' => $isTestToken,
            ]);

            $response = Http::withToken($accessToken)
                ->withHeaders([
                    'Content-Type' => 'application/json',
                    'X-Idempotency-Key' => $order->id,
                ])
                ->timeout(30)
                ->retry(2, 1000)
                ->post('https://api.mercadopago.com/checkout/preferences', $payload);

            if ($response->failed()) {
                // Cancelar o pedido para que o cliente possa tentar novamente
                DB::transaction(function () use ($order) {
                    $order->update(['status' => 'cancelled']);
                    $order->payments()->update(['status' => 'cancelled']);
                    
                    // Devolver estoque
                    foreach ($order->items as $item) {
                        $product = Product::find($item->product_id);
                        if ($product) {
                            $product->increment('stock', $item->quantity);
                        }
                    }
                });

                $errorDetails = $response->json();
                
                Log::error('Erro ao criar preferência Mercado Pago', [
                    'tenant_id'   => $tenant->id,
                    'order_id'    => $order->id,
                    'http_status' => $response->status(),
                    'response_body' => $errorDetails,
                    'customer_email' => $customer->email,
                ]);

                // Mensagem específica para erro de política
                $errorMessage = 'Erro ao criar preferência de pagamento. Tente novamente.';
                
                if (isset($errorDetails['code']) && $errorDetails['code'] === 'PA_UNAUTHORIZED_RESULT_FROM_POLICIES') {
                    $errorMessage = 'Não foi possível processar o pagamento. Possíveis causas: conta do Mercado Pago não verificada, CPF inválido ou restrições de segurança. Entre em contato com o suporte.';
                    
                    Log::warning('Erro de política do Mercado Pago', [
                        'tenant_id' => $tenant->id,
                        'customer_id' => $customer->id,
                        'customer_email' => $customer->email,
                        'has_cpf' => !empty($customer->cpf),
                    ]);
                }

                return response()->json([
                    'message' => $errorMessage,
                    'status'  => 'error',
                    'debug' => config('app.debug') ? $errorDetails : null,
                ], 502);
            }

            $data         = $response->json();
            $preferenceId = $data['id'] ?? null;

            $order->payments()->first()?->update(['mp_preference_id' => $preferenceId]);

            return response()->json([
                'data' => [
                    'init_point'         => $data['init_point'] ?? null,
                    'sandbox_init_point' => $data['sandbox_init_point'] ?? null,
                    'preference_id'      => $preferenceId,
                    'order_id'           => $order->id,
                ],
                'message' => 'Preferência criada com sucesso.',
                'status'  => 'success',
            ]);

        } catch (\Exception $e) {
            // Cancelar pedido e devolver estoque em caso de exceção
            DB::transaction(function () use ($order) {
                $order->update(['status' => 'cancelled']);
                $order->payments()->update(['status' => 'cancelled']);
                
                // Devolver estoque
                foreach ($order->items as $item) {
                    $product = Product::find($item->product_id);
                    if ($product) {
                        $product->increment('stock', $item->quantity);
                    }
                }
            });
            
            Log::error('Exceção ao criar preferência Mercado Pago', [
                'tenant_id' => $tenant->id,
                'order_id'  => $order->id,
                'error'     => $e->getMessage(),
                'trace'     => $e->getTraceAsString(),
            ]);

            return response()->json([
                'message' => 'Erro ao processar pagamento. Tente novamente mais tarde.',
                'status'  => 'error',
                'debug' => config('app.debug') ? $e->getMessage() : null,
            ], 500);
        }
    }
}
