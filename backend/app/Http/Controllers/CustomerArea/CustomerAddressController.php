<?php

namespace App\Http\Controllers\CustomerArea;

use App\Http\Controllers\Controller;
use App\Models\Address;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class CustomerAddressController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $customer = $request->user('customer');
        $addresses = $customer->addresses()->orderBy('is_default', 'desc')->get();

        return response()->json([
            'data' => $addresses,
            'message' => 'Endereços carregados.',
            'status' => 200,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $customer = $request->user('customer');

        $validator = Validator::make($request->all(), [
            'label' => 'nullable|string|max:50',
            'cep' => 'required|string|size:9',
            'street' => 'required|string|max:255',
            'number' => 'required|string|max:20',
            'complement' => 'nullable|string|max:255',
            'neighborhood' => 'required|string|max:100',
            'city' => 'required|string|max:100',
            'state' => 'required|string|size:2',
            'is_default' => 'boolean',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Erro de validação.',
                'errors' => $validator->errors(),
                'status' => 422,
            ], 422);
        }

        $address = $customer->addresses()->create($request->all());

        return response()->json([
            'data' => $address,
            'message' => 'Endereço criado com sucesso.',
            'status' => 201,
        ], 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $customer = $request->user('customer');
        $address = $customer->addresses()->findOrFail($id);

        $validator = Validator::make($request->all(), [
            'label' => 'nullable|string|max:50',
            'cep' => 'string|size:9',
            'street' => 'string|max:255',
            'number' => 'string|max:20',
            'complement' => 'nullable|string|max:255',
            'neighborhood' => 'string|max:100',
            'city' => 'string|max:100',
            'state' => 'string|size:2',
            'is_default' => 'boolean',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Erro de validação.',
                'errors' => $validator->errors(),
                'status' => 422,
            ], 422);
        }

        $address->update($request->all());

        return response()->json([
            'data' => $address->fresh(),
            'message' => 'Endereço atualizado.',
            'status' => 200,
        ]);
    }

    public function destroy(Request $request, string $id): JsonResponse
    {
        $customer = $request->user('customer');
        $address = $customer->addresses()->findOrFail($id);

        $address->delete();

        return response()->json([
            'message' => 'Endereço removido.',
            'status' => 200,
        ]);
    }
}
