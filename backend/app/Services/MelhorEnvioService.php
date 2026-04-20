<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class MelhorEnvioService
{
    private string $apiUrl;
    private ?string $token;
    private bool $sandbox;

    public function __construct()
    {
        $this->sandbox = config('services.melhorenvio.sandbox', true);
        $this->apiUrl = $this->sandbox 
            ? 'https://sandbox.melhorenvio.com.br/api/v2'
            : 'https://melhorenvio.com.br/api/v2';
        $this->token = config('services.melhorenvio.token');
    }

    /**
     * Calcula frete para um endereço de destino.
     * 
     * @param array $params [
     *   'from' => ['postal_code' => '01310-100'],
     *   'to' => ['postal_code' => '05508-020'],
     *   'package' => [
     *     'weight' => 0.3,      // kg
     *     'width' => 11,        // cm
     *     'height' => 2,        // cm
     *     'length' => 16,       // cm
     *   ]
     * ]
     * @return array
     */
    public function calcularFrete(array $params): array
    {
        if (!$this->token) {
            Log::warning('Token do Melhor Envio não configurado');
            return $this->getMockShippingOptions();
        }

        try {
            $payload = [
                'from' => [
                    'postal_code' => $this->limparCep($params['from']['postal_code']),
                ],
                'to' => [
                    'postal_code' => $this->limparCep($params['to']['postal_code']),
                ],
                'package' => [
                    'weight' => (float) $params['package']['weight'],
                    'width' => (int) $params['package']['width'],
                    'height' => (int) $params['package']['height'],
                    'length' => (int) $params['package']['length'],
                ],
            ];

            Log::info('Calculando frete via Melhor Envio', [
                'payload' => $payload,
                'sandbox' => $this->sandbox,
            ]);

            $response = Http::withToken($this->token)
                ->timeout(15)
                ->post("{$this->apiUrl}/me/shipment/calculate", $payload);

            if ($response->failed()) {
                Log::error('Erro ao calcular frete no Melhor Envio', [
                    'status' => $response->status(),
                    'body' => $response->json(),
                ]);

                return $this->getMockShippingOptions();
            }

            $data = $response->json();

            return $this->formatarOpcoesFrete($data);

        } catch (\Exception $e) {
            Log::error('Exceção ao calcular frete', [
                'message' => $e->getMessage(),
            ]);

            return $this->getMockShippingOptions();
        }
    }

    /**
     * Formata as opções de frete retornadas pela API.
     */
    private function formatarOpcoesFrete(array $data): array
    {
        $opcoes = [];

        foreach ($data as $item) {
            if (isset($item['error']) && $item['error']) {
                continue;
            }

            $opcoes[] = [
                'id' => $item['id'] ?? null,
                'name' => $item['name'] ?? 'Transportadora',
                'company' => $item['company']['name'] ?? 'Correios',
                'price' => (float) ($item['price'] ?? 0),
                'delivery_time' => (int) ($item['delivery_time'] ?? 0),
                'custom_delivery_time' => (int) ($item['custom_delivery_time'] ?? 0),
                'delivery_range' => [
                    'min' => (int) ($item['delivery_range']['min'] ?? 0),
                    'max' => (int) ($item['delivery_range']['max'] ?? 0),
                ],
            ];
        }

        usort($opcoes, fn($a, $b) => $a['price'] <=> $b['price']);

        return $opcoes;
    }

    /**
     * Retorna opções de frete mockadas para quando a API não está configurada.
     */
    private function getMockShippingOptions(): array
    {
        return [
            [
                'id' => 1,
                'name' => 'PAC',
                'company' => 'Correios',
                'price' => 15.90,
                'delivery_time' => 7,
                'custom_delivery_time' => 7,
                'delivery_range' => [
                    'min' => 5,
                    'max' => 9,
                ],
            ],
            [
                'id' => 2,
                'name' => 'SEDEX',
                'company' => 'Correios',
                'price' => 28.50,
                'delivery_time' => 3,
                'custom_delivery_time' => 3,
                'delivery_range' => [
                    'min' => 2,
                    'max' => 4,
                ],
            ],
        ];
    }

    /**
     * Remove caracteres não numéricos do CEP.
     */
    private function limparCep(string $cep): string
    {
        return preg_replace('/\D/', '', $cep);
    }

    /**
     * Valida se um CEP é válido.
     */
    public function validarCep(string $cep): bool
    {
        $cepLimpo = $this->limparCep($cep);
        return strlen($cepLimpo) === 8;
    }
}
