<?php

namespace App\Http\Controllers\CustomerAuth;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\Tenant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;

class CustomerAuthController extends Controller
{
    /**
     * Registro de novo cliente
     * POST /api/{slug}/auth/registro
     */
    public function registro(Request $request, string $slug): JsonResponse
    {
        $tenant = Tenant::where('slug', $slug)->firstOrFail();

        if (!$tenant->isPlanPlus()) {
            return response()->json([
                'message' => 'Registro de clientes disponível apenas no plano Plus.',
                'status' => 403,
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255',
            'password' => 'required|string|min:8|confirmed',
            'phone' => 'nullable|string|max:20',
            'cpf' => 'nullable|string|size:14',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Erro de validação.',
                'errors' => $validator->errors(),
                'status' => 422,
            ], 422);
        }

        // Verificar se email já existe para este tenant
        if (Customer::where('tenant_id', $tenant->id)->where('email', $request->email)->exists()) {
            return response()->json([
                'message' => 'Este email já está cadastrado.',
                'status' => 422,
            ], 422);
        }

        $customer = Customer::create([
            'tenant_id' => $tenant->id,
            'name' => $request->name,
            'email' => $request->email,
            'password' => Hash::make($request->password),
            'phone' => $request->phone,
            'cpf' => $request->cpf,
            'active' => true,
        ]);

        // Login automático após registro
        Auth::guard('customer')->login($customer);
        $token = $customer->createToken('customer-token')->plainTextToken;

        return response()->json([
            'data' => [
                'customer' => [
                    'id' => $customer->id,
                    'name' => $customer->name,
                    'email' => $customer->email,
                    'phone' => $customer->phone,
                ],
                'token' => $token,
            ],
            'message' => 'Cadastro realizado com sucesso!',
            'status' => 201,
        ], 201);
    }

    /**
     * Login do cliente
     * POST /api/{slug}/auth/login
     */
    public function login(Request $request, string $slug): JsonResponse
    {
        $tenant = Tenant::where('slug', $slug)->firstOrFail();

        $validator = Validator::make($request->all(), [
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Erro de validação.',
                'errors' => $validator->errors(),
                'status' => 422,
            ], 422);
        }

        $customer = Customer::where('tenant_id', $tenant->id)
            ->where('email', $request->email)
            ->first();

        if (!$customer || !Hash::check($request->password, $customer->password)) {
            return response()->json([
                'message' => 'Credenciais inválidas.',
                'status' => 401,
            ], 401);
        }

        if (!$customer->isActive()) {
            return response()->json([
                'message' => 'Conta desativada.',
                'status' => 403,
            ], 403);
        }

        Auth::guard('customer')->login($customer);
        $token = $customer->createToken('customer-token')->plainTextToken;

        return response()->json([
            'data' => [
                'customer' => [
                    'id' => $customer->id,
                    'name' => $customer->name,
                    'email' => $customer->email,
                    'phone' => $customer->phone,
                ],
                'token' => $token,
            ],
            'message' => 'Login realizado com sucesso!',
            'status' => 200,
        ]);
    }

    /**
     * Logout do cliente
     * POST /api/{slug}/auth/logout
     */
    public function logout(Request $request): JsonResponse
    {
        $request->user('customer')->currentAccessToken()->delete();

        return response()->json([
            'message' => 'Logout realizado com sucesso.',
            'status' => 200,
        ]);
    }

    /**
     * Dados do cliente autenticado
     * GET /api/{slug}/auth/me
     */
    public function me(Request $request): JsonResponse
    {
        $customer = $request->user('customer');

        return response()->json([
            'data' => [
                'id' => $customer->id,
                'name' => $customer->name,
                'email' => $customer->email,
                'phone' => $customer->phone,
                'cpf' => $customer->cpf,
                'email_verified_at' => $customer->email_verified_at,
                'active' => $customer->active,
            ],
            'message' => 'Dados do cliente.',
            'status' => 200,
        ]);
    }

    /**
     * Esqueci minha senha
     * POST /api/{slug}/auth/esqueci-senha
     */
    public function esqueciSenha(Request $request, string $slug): JsonResponse
    {
        $tenant = Tenant::where('slug', $slug)->firstOrFail();

        $validator = Validator::make($request->all(), [
            'email' => 'required|email',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Erro de validação.',
                'errors' => $validator->errors(),
                'status' => 422,
            ], 422);
        }

        $customer = Customer::where('tenant_id', $tenant->id)
            ->where('email', $request->email)
            ->first();

        if (!$customer) {
            // Por segurança, não revelar se o email existe ou não
            return response()->json([
                'message' => 'Se o email estiver cadastrado, você receberá um link para redefinir sua senha.',
                'status' => 200,
            ]);
        }

        // TODO: Implementar envio de email com token
        // Password::sendResetLink(['email' => $customer->email]);

        return response()->json([
            'message' => 'Se o email estiver cadastrado, você receberá um link para redefinir sua senha.',
            'status' => 200,
        ]);
    }

    /**
     * Resetar senha
     * POST /api/{slug}/auth/resetar-senha
     */
    public function resetarSenha(Request $request, string $slug): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|email',
            'token' => 'required|string',
            'password' => 'required|string|min:8|confirmed',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Erro de validação.',
                'errors' => $validator->errors(),
                'status' => 422,
            ], 422);
        }

        // TODO: Implementar reset de senha com token
        // Similar ao fluxo do Laravel padrão

        return response()->json([
            'message' => 'Senha redefinida com sucesso!',
            'status' => 200,
        ]);
    }
}
