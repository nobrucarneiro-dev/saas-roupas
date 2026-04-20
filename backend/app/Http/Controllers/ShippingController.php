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
            'destination_cep' => 'required|string|min:8|max:9',
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|uuid',
            'items.*.quantity' => 'required|integer|min:1',
        ]);

        if (!$this->melhorEnvioService->validarCep($validated['destination_cep'])) {
            return response()->json([
                'message' => 'CEP de destino inválido.',
                'status' => 'error',
            ], 422);
        }

        if (!$tenant->shipping_origin_cep) {
            return response()->json([
                'message' => 'CEP de origem não configurado para esta loja.',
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
            return response()->json([
                'message' => 'Um ou mais produtos não foram encontrados.',
                'status' => 'error',
            ], 422);
        }

        $totalWeight = 0;
        $totalQuantity = 0;

        foreach ($validated['items'] as $item) {
            $totalQuantity += (int) $item['quantity'];
            $totalWeight += $tenant->shipping_default_weight * (int) $item['quantity'];
        }

        $packageDimensions = $this->calcularDimensoesPacote($tenant, $totalQuantity);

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

            if (empty($shippingOptions)) {
                return response()->json([
                    'message' => 'Nenhuma opção de frete disponível para este CEP.',
                    'status' => 'error',
                ], 422);
            }

            return response()->json([
                'data' => [
                    'options' => $shippingOptions,
                    'package' => [
                        'weight' => $totalWeight,
                        'dimensions' => $packageDimensions,
                    ],
                ],
                'message' => 'Frete calculado com sucesso.',
                'status' => 'success',
            ]);

        } catch (\Exception $e) {
            Log::error('Erro ao calcular frete', [
                'tenant_id' => $tenant->id,
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'message' => 'Erro ao calcular frete. Tente novamente.',
                'status' => 'error',
            ], 500);
        }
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
