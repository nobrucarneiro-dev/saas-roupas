<?php

namespace App\Http\Controllers\Publico;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Http;

class CepController extends Controller
{
    public function show(string $slug, string $cep): JsonResponse
    {
        // Remove caracteres não numéricos
        $cep = preg_replace('/\D/', '', $cep);

        if (strlen($cep) !== 8) {
            return response()->json([
                'message' => 'CEP inválido. Deve conter 8 dígitos.',
                'status' => 400,
            ], 400);
        }

        try {
            $response = Http::timeout(5)->get("https://viacep.com.br/ws/{$cep}/json/");

            if (!$response->successful()) {
                return response()->json([
                    'message' => 'Erro ao consultar CEP.',
                    'status' => 500,
                ], 500);
            }

            $data = $response->json();

            if (isset($data['erro']) && $data['erro'] === true) {
                return response()->json([
                    'message' => 'CEP não encontrado.',
                    'status' => 404,
                ], 404);
            }

            return response()->json([
                'data' => [
                    'cep' => $data['cep'] ?? null,
                    'rua' => $data['logradouro'] ?? '',
                    'complemento' => $data['complemento'] ?? '',
                    'bairro' => $data['bairro'] ?? '',
                    'cidade' => $data['localidade'] ?? '',
                    'estado' => $data['uf'] ?? '',
                ],
                'message' => 'CEP encontrado.',
                'status' => 200,
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erro ao consultar CEP: ' . $e->getMessage(),
                'status' => 500,
            ], 500);
        }
    }
}
