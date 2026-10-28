<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\Payment;
use App\Models\Product;
use App\Models\Tenant;
use App\Models\FunnelEvent;
use App\Services\InventoryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class CheckoutController extends Controller
{
    /**
     * Persiste Order + OrderItems + Payment, então cria preferência no Mercado Pago.
     * Aceita visitante (dados de contato no payload) ou Customer autenticado.
     *
     * POST /api/{slug}/checkout/criar-preferencia
     */
    public function criarPreferencia(Request $request, string $slug, InventoryService $inventory): JsonResponse
    {
        $customer = auth('customer')->user();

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
            'items.*.variant_id' => 'nullable|uuid',
            'items.*.size'       => 'nullable|string|max:50',
            'items.*.color'      => 'nullable|string|max:80',
            'payment_method'     => 'nullable|string|in:checkout,pix',
            
            // Dados de frete
            'shipping_method' => 'nullable|string|in:pickup,local,arrange,national',
            'shipping_service' => 'nullable|string',
            'shipping_cost' => 'nullable|numeric|min:0',
            'shipping_delivery_days' => 'nullable|integer',
            'shipping_company' => 'nullable|string',
            
            // Endereço de entrega
            'shipping_cep' => 'nullable|required_unless:shipping_method,pickup|string|min:8|max:9',
            'shipping_rua' => 'nullable|required_unless:shipping_method,pickup|string|max:255',
            'shipping_numero' => 'nullable|required_unless:shipping_method,pickup|string|max:50',
            'shipping_complemento' => 'nullable|string|max:255',
            'shipping_bairro' => 'nullable|required_unless:shipping_method,pickup|string|max:100',
            'shipping_cidade' => 'nullable|required_unless:shipping_method,pickup|string|max:100',
            'shipping_estado' => 'nullable|required_unless:shipping_method,pickup|string|size:2',
            'tracking_source' => ['nullable', 'string', 'max:50', 'regex:/^[a-zA-Z0-9_.-]+$/'],
            'tracking_visitor_id' => ['nullable', 'uuid'],
            ...($customer ? [] : [
                'customer_name' => 'required|string|max:255',
                'customer_email' => 'required|email|max:255',
                'customer_phone' => 'required|string|min:10|max:30',
            ]),
        ]);

        $validated['shipping_method'] = $validated['shipping_method'] ?? 'national';
        $delivery = match ($validated['shipping_method']) {
            'pickup' => $tenant->shipping_pickup_enabled
                ? ['cost' => 0, 'service' => 'Retirada no local', 'company' => $tenant->name]
                : null,
            'local' => $tenant->shipping_local_enabled
                ? ['cost' => (float) $tenant->shipping_local_fee, 'service' => 'Entrega local', 'company' => $tenant->name]
                : null,
            'arrange' => $tenant->shipping_arrange_enabled
                ? ['cost' => 0, 'service' => 'Entrega a combinar', 'company' => $tenant->name]
                : null,
            'national' => ($tenant->shipping_national_enabled ?? true)
                ? ['cost' => (float) ($validated['shipping_cost'] ?? 0), 'service' => $validated['shipping_service'] ?? 'Frete nacional', 'company' => $validated['shipping_company'] ?? null]
                : null,
        };

        if (! $delivery) {
            return response()->json(['message' => 'A modalidade de entrega selecionada não está disponível.', 'status' => 422], 422);
        }

        $validated['shipping_cost'] = $delivery['cost'];
        $validated['shipping_service'] = $delivery['service'];
        $validated['shipping_company'] = $delivery['company'];

        $buyerName = $customer?->name ?? $validated['customer_name'];
        $buyerEmail = strtolower(trim($customer?->email ?? $validated['customer_email']));
        $buyerPhone = $customer?->phone ?? $validated['customer_phone'];
        $paymentMethod = $validated['payment_method'] ?? 'checkout';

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
            'customer_id' => $customer?->id,
            'buyer_email' => $buyerEmail,
            'is_test_mode' => $isTestToken,
            'items_count' => count($validated['items']),
        ]);

        // Persiste tudo antes de chamar o Mercado Pago
        $order = DB::transaction(function () use ($tenant, $customer, $buyerName, $buyerPhone, $validated, $inventory, $paymentMethod) {
            $subtotal = 0.0;
            $lines = $inventory->reserve($tenant->id, $validated['items']);

            $order = Order::create([
                'tenant_id'      => $tenant->id,
                'customer_id'    => $customer?->id,
                'customer_name'  => $buyerName,
                'customer_phone' => $buyerPhone,
                'status'         => $paymentMethod === 'pix' ? 'pending_payment' : 'new',
                'sales_channel'  => 'online',
                'payment_method' => $paymentMethod === 'pix' ? 'pix' : null,
                'source'         => $validated['tracking_source'] ?? null,
                'total'          => 0,
                
                // Dados de frete
                'shipping_method' => $validated['shipping_method'] ?? null,
                'shipping_service' => $validated['shipping_service'] ?? null,
                'shipping_cost' => $validated['shipping_cost'] ?? 0,
                'shipping_delivery_days' => $validated['shipping_delivery_days'] ?? null,
                'shipping_company' => $validated['shipping_company'] ?? null,
                
                // Endereço de entrega
                'shipping_cep' => $validated['shipping_cep'] ?? null,
                'shipping_rua' => $validated['shipping_rua'] ?? null,
                'shipping_numero' => $validated['shipping_numero'] ?? null,
                'shipping_complemento' => $validated['shipping_complemento'] ?? null,
                'shipping_bairro' => $validated['shipping_bairro'] ?? null,
                'shipping_cidade' => $validated['shipping_cidade'] ?? null,
                'shipping_estado' => isset($validated['shipping_estado']) ? strtoupper($validated['shipping_estado']) : null,
            ]);

            foreach ($lines as $line) {
                $product = $line['product'];
                $subtotal += (float) $product->price * $line['quantity'];

                $order->items()->create([
                    'product_id'   => $product->id,
                    'product_variant_id' => $line['variant']?->id,
                    'product_name' => $product->name,
                    'size'         => $line['size'],
                    'color'        => $line['color'],
                    'price'        => $product->price,
                    'quantity'     => $line['quantity'],
                ]);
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

            return $order->fresh()->load('items');
        });

        $mpItems = $order->items->map(function ($item) {
            $unitPrice = (float) $item->price;
            
            // Mercado Pago requer preço unitário mínimo
            if ($unitPrice <= 0) {
                throw new \Exception("O produto \"{$item->product_name}\" tem preço inválido.");
            }
            
            return [
                'title'       => $item->product_name,
                'quantity'    => (int) $item->quantity,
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
                'name'  => substr($buyerName, 0, 255),
                'email' => $buyerEmail,
            ],
        ];
        
        // Validar e-mail
        if (!filter_var($buyerEmail, FILTER_VALIDATE_EMAIL)) {
            Log::error('E-mail do cliente inválido', [
                'tenant_id' => $tenant->id,
                'customer_email' => $buyerEmail,
            ]);
            return response()->json([
                'message' => 'E-mail do cliente inválido. Atualize seu cadastro.',
                'status'  => 'error',
            ], 422);
        }
        
        // Adicionar CPF se disponível (ajuda a evitar bloqueios de política)
        if (!empty($customer?->cpf)) {
            $cpfLimpo = preg_replace('/\D/', '', $customer->cpf);
            if (strlen($cpfLimpo) === 11) {
                $payload['payer']['identification'] = [
                    'type' => 'CPF',
                    'number' => $cpfLimpo,
                ];
            }
        }

        if ($buyerPhone) {
            $phoneNumber = preg_replace('/\D/', '', $buyerPhone);
            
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
        $backendUrl = rtrim(config('app.url'), '/');
        $payload['notification_url'] = "{$backendUrl}/api/webhook/mercadopago";

        $pixExpiresAt = now()->addMinutes(30);
        if ($paymentMethod === 'pix') {
            $payload = [
                'transaction_amount' => (float) $order->total,
                'description' => "Pedido {$tenant->name}",
                'payment_method_id' => 'pix',
                'external_reference' => (string) $order->id,
                'notification_url' => "{$backendUrl}/api/webhook/mercadopago",
                'date_of_expiration' => $pixExpiresAt->toIso8601String(),
                'payer' => array_filter([
                    'email' => $buyerEmail,
                    'first_name' => $buyerName,
                    'identification' => $payload['payer']['identification'] ?? null,
                ]),
            ];
        }

        try {
            Log::info('Criando preferência Mercado Pago', [
                'tenant_id' => $tenant->id,
                'order_id' => $order->id,
                'customer_email' => $buyerEmail,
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
                ->post($paymentMethod === 'pix'
                    ? 'https://api.mercadopago.com/v1/payments'
                    : 'https://api.mercadopago.com/checkout/preferences', $payload);

            if ($response->failed()) {
                // Cancelar o pedido para que o cliente possa tentar novamente
                DB::transaction(function () use ($order, $inventory) {
                    $order->update(['status' => 'cancelled']);
                    $order->payments()->update(['status' => 'cancelled']);
                    $inventory->release($order);
                });

                $errorDetails = $response->json();
                
                Log::error('Erro ao criar preferência Mercado Pago', [
                    'tenant_id'   => $tenant->id,
                    'order_id'    => $order->id,
                    'http_status' => $response->status(),
                    'response_body' => $errorDetails,
                    'customer_email' => $buyerEmail,
                ]);

                // Mensagem específica para erro de política
                $errorMessage = 'Erro ao criar preferência de pagamento. Tente novamente.';
                
                if (isset($errorDetails['code']) && $errorDetails['code'] === 'PA_UNAUTHORIZED_RESULT_FROM_POLICIES') {
                    $errorMessage = 'Não foi possível processar o pagamento. Possíveis causas: conta do Mercado Pago não verificada, CPF inválido ou restrições de segurança. Entre em contato com o suporte.';
                    
                    Log::warning('Erro de política do Mercado Pago', [
                        'tenant_id' => $tenant->id,
                        'customer_id' => $customer?->id,
                        'customer_email' => $buyerEmail,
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

            if ($paymentMethod === 'pix') {
                $transactionData = data_get($data, 'point_of_interaction.transaction_data', []);
                $payment = $order->payments()->first();
                $payment?->update([
                    'mp_payment_id' => isset($data['id']) ? (string) $data['id'] : null,
                    'status' => $data['status'] ?? 'pending',
                    'status_detail' => $data['status_detail'] ?? null,
                    'payment_method' => 'pix',
                    'payment_type' => 'bank_transfer',
                    'pix_qr_code' => $transactionData['qr_code'] ?? null,
                    'pix_qr_code_base64' => $transactionData['qr_code_base64'] ?? null,
                    'pix_ticket_url' => $transactionData['ticket_url'] ?? null,
                    'expires_at' => $pixExpiresAt,
                ]);

                if (empty($transactionData['qr_code'])) {
                    throw new \RuntimeException('O Mercado Pago não retornou o código Pix.');
                }

                \App\Jobs\ExpirePixPaymentJob::dispatch($payment->id)->delay($pixExpiresAt);

                return response()->json([
                    'data' => [
                        'payment_type' => 'pix',
                        'payment_id' => (string) ($data['id'] ?? ''),
                        'order_id' => $order->id,
                        'qr_code' => $transactionData['qr_code'],
                        'qr_code_base64' => $transactionData['qr_code_base64'] ?? null,
                        'ticket_url' => $transactionData['ticket_url'] ?? null,
                        'expires_at' => $pixExpiresAt->toIso8601String(),
                    ],
                    'message' => 'Pix criado com sucesso.',
                    'status' => 'success',
                ]);
            }

            $preferenceId = $data['id'] ?? null;

            $order->payments()->first()?->update(['mp_preference_id' => $preferenceId]);

            // Analytics must never turn a valid payment preference into a failed checkout.
            try {
                FunnelEvent::create([
                    'tenant_id' => $tenant->id,
                    'order_id' => $order->id,
                    'event' => 'payment_created',
                    'source' => $validated['tracking_source'] ?? null,
                    'visitor_id' => $validated['tracking_visitor_id'] ?? null,
                ]);
            } catch (\Throwable $trackingError) {
                Log::warning('[analytics] Não foi possível registrar payment_created', [
                    'tenant_id' => $tenant->id,
                    'order_id' => $order->id,
                    'error' => $trackingError->getMessage(),
                ]);
            }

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
            DB::transaction(function () use ($order, $inventory) {
                $order->update(['status' => 'cancelled']);
                $order->payments()->update(['status' => 'cancelled']);
                $inventory->release($order);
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
