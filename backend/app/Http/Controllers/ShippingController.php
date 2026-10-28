<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\Tenant;
use App\Services\MelhorEnvioService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class ShippingController extends Controller
{
    public function __construct(
        private MelhorEnvioService $melhorEnvioService
    ) {}

    /**
     * Calcula opções de frete para um carrinho.
     * 
     * POST /api/{slug}/calcular-frete
     * 
     * Body: {
     *   "destination_cep": "05508-020",
     *   "items": [
     *     {"product_id": "uuid", "quantity": 2},
     *     {"product_id": "uuid", "quantity": 1}
     *   ]
     * }
     */
    public function calcular(Request $request, string $slug): JsonResponse
    {
        $tenant = Tenant::where('slug', $slug)
            ->where('active', true)
            ->firstOrFail();

        $validated = $request->validate([
            'destination_cep' => 'nullable|string|min:8|max:9',
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|uuid',
            'items.*.quantity' => 'required|integer|min:1',
        ]);

        $simpleOptions = $this->simpleOptions($tenant);
        $nationalEnabled = (bool) ($tenant->shipping_national_enabled ?? true);

        if ($nationalEnabled && (empty($validated['destination_cep']) || !$this->melhorEnvioService->validarCep($validated['destination_cep']))) {
            return response()->json([
                'message' => 'CEP de destino inválido.',
                'error_code' => 'invalid_destination_cep',
                'status' => 'error',
            ], 422);
        }

        if ($nationalEnabled && !$tenant->shipping_origin_cep) {
            return response()->json([
                'message' => 'CEP de origem não configurado para esta loja.',
                'error_code' => 'origin_cep_not_configured',
                'status' => 'error',
            ], 422);
        }

        $productIds = collect($validated['items'])->pluck('product_id')->unique()->values();

        $products = Product::where('tenant_id', $tenant->id)
            ->where('active', true)
            ->whereIn('id', $productIds)
            ->get()
            ->keyBy('id');

        if ($products->count() !== $productIds->count()) {
            $missingProductIds = $productIds
                ->reject(fn (string $productId) => $products->has($productId))
                ->values();

            return response()->json([
                'data' => [
                    'missing_product_ids' => $missingProductIds,
                ],
                'message' => 'Um ou mais produtos não estão mais disponíveis.',
                'error_code' => 'products_unavailable',
                'status' => 'error',
            ], 422);
        }

        if (! $nationalEnabled) {
            return response()->json([
                'data' => ['options' => $simpleOptions, 'package' => null],
                'message' => 'Opções de entrega carregadas.',
                'status' => 'success',
            ]);
        }

        $totalWeight = 0;
        $totalQuantity = 0;

        foreach ($validated['items'] as $item) {
            $totalQuantity += (int) $item['quantity'];
            $totalWeight += $tenant->shipping_default_weight * (int) $item['quantity'];
        }

        $packageDimensions = $this->calcularDimensoesPacote($tenant, $totalQuantity);

        if ($totalWeight <= 0 || $totalWeight > 30 || collect($packageDimensions)->contains(fn ($dimension) => $dimension < 2 || $dimension > 200)) {
            return response()->json([
                'message' => 'As dimensões ou o peso configurados pela loja estão fora dos limites permitidos.',
                'error_code' => 'invalid_package_dimensions',
                'status' => 'error',
            ], 422);
        }

        try {
            $shippingOptions = $this->melhorEnvioService->calcularFrete([
                'from' => [
                    'postal_code' => $tenant->shipping_origin_cep,
                ],
                'to' => [
                    'postal_code' => $validated['destination_cep'],
                ],
                'package' => [
                    'weight' => $totalWeight,
                    'width' => $packageDimensions['width'],
                    'height' => $packageDimensions['height'],
                    'length' => $packageDimensions['length'],
                ],
            ]);

            $shippingOptions = collect($shippingOptions)->map(function (array $option) {
                $option['method'] = 'national';
                return $option;
            })->all();

            if (empty($shippingOptions) && empty($simpleOptions)) {
                return response()->json([
                    'message' => 'Nenhuma opção de frete disponível para este CEP.',
                    'error_code' => 'cep_without_coverage',
                    'status' => 'error',
                ], 422);
            }

            return response()->json([
                'data' => [
                    'options' => [...$simpleOptions, ...$shippingOptions],
                    'package' => [
                        'weight' => $totalWeight,
                        'dimensions' => $packageDimensions,
                    ],
                ],
                'message' => empty($shippingOptions) ? 'Frete nacional indisponível; exibindo alternativas da loja.' : 'Frete calculado com sucesso.',
                'status' => 'success',
            ]);

        } catch (\Exception $e) {
            Log::error('Erro ao calcular frete', [
                'tenant_id' => $tenant->id,
                'error' => $e->getMessage(),
            ]);

            if (! empty($simpleOptions)) {
                return response()->json([
                    'data' => ['options' => $simpleOptions, 'package' => null],
                    'message' => 'Frete nacional temporariamente indisponível; escolha outra modalidade.',
                    'error_code' => 'national_provider_fallback',
                    'status' => 'success',
                ]);
            }

            return response()->json([
                'message' => 'O serviço de frete está temporariamente indisponível. Tente novamente.',
                'error_code' => 'shipping_provider_unavailable',
                'status' => 'error',
            ], 503);
        }
    }

    private function simpleOptions(Tenant $tenant): array
    {
        $options = [];
        if ($tenant->shipping_pickup_enabled) {
            $options[] = [
                'id' => 'pickup', 'method' => 'pickup', 'name' => 'Retirada no local',
                'company' => $tenant->name, 'price' => 0, 'delivery_time' => 0,
                'description' => $tenant->shipping_pickup_address ?: 'Endereço informado pela loja após a compra.',
            ];
        }
        if ($tenant->shipping_local_enabled) {
            $options[] = [
                'id' => 'local', 'method' => 'local', 'name' => 'Entrega local',
                'company' => $tenant->name, 'price' => (float) $tenant->shipping_local_fee,
                'delivery_time' => 1, 'description' => 'Entrega local com valor fixo.',
            ];
        }
        if ($tenant->shipping_arrange_enabled) {
            $options[] = [
                'id' => 'arrange', 'method' => 'arrange', 'name' => 'Entrega a combinar',
                'company' => $tenant->name, 'price' => 0, 'delivery_time' => 0,
                'description' => 'Prazo e valor combinados diretamente pelo WhatsApp.',
            ];
        }
        return $options;
    }

    /**
     * Calcula dimensões do pacote baseado na quantidade de itens.
     * Por simplicidade, aumenta as dimensões proporcionalmente.
     */
    private function calcularDimensoesPacote(Tenant $tenant, int $totalQuantity): array
    {
        $baseWidth = $tenant->shipping_default_width;
        $baseHeight = $tenant->shipping_default_height;
        $baseLength = $tenant->shipping_default_length;

        if ($totalQuantity <= 1) {
            return [
                'width' => $baseWidth,
                'height' => $baseHeight,
                'length' => $baseLength,
            ];
        }

        $multiplier = min(ceil(sqrt($totalQuantity)), 3);

        return [
            'width' => $baseWidth,
            'height' => (int) min($baseHeight * $multiplier, 60),
            'length' => (int) min($baseLength * $multiplier, 60),
        ];
    }
}
