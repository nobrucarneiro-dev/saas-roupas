<?php

namespace App\Http\Controllers\CustomerAuth;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\Tenant;
use App\Notifications\CustomerResetPassword;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\Validator;

class CustomerAuthController extends Controller
{
    /**
     * Registro de novo cliente (global — sem vínculo com tenant).
     * Apenas em lojas com plano Plus.
     * POST /api/{slug}/auth/registro
     */
    public function registro(Request $request, string $slug): JsonResponse
    {
        $tenant = Tenant::where('slug', $slug)->firstOrFail();

        if (! $tenant->isPlanPlus()) {
            return response()->json([
                'message' => 'Registro de clientes disponível apenas no plano Plus.',
                'status'  => 403,
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'name'     => 'required|string|max:255',
            'email'    => 'required|email|max:255',
            'password' => 'required|string|min:8|confirmed',
            'phone'    => 'nullable|string|max:20',
            'cpf'      => 'nullable|string|size:14',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Erro de validação.',
                'errors'  => $validator->errors(),
                'status'  => 422,
            ], 422);
        }

        $email = strtolower(trim($request->email));

        if (Customer::whereRaw('LOWER(email) = ?', [$email])->exists()) {
            return response()->json([
                'message' => 'Este email já está cadastrado.',
                'status'  => 422,
            ], 422);
        }

        $customer = Customer::create([
            'name'     => $request->name,
            'email'    => $email,
            'password' => Hash::make($request->password),
            'phone'    => $request->phone,
            'cpf'      => $request->cpf,
            'active'   => true,
        ]);

        auth('customer')->login($customer);

        if ($request->hasSession()) {
            $request->session()->regenerate();
        }

        return response()->json([
            'data' => [
                'id'    => $customer->id,
                'name'  => $customer->name,
                'email' => $customer->email,
                'phone' => $customer->phone,
            ],
            'message' => 'Cadastro realizado com sucesso!',
            'status'  => 201,
        ], 201);
    }

    /**
     * Login do cliente (global — uma conta funciona em todas as lojas Plus).
     * POST /api/{slug}/auth/login
     */
    public function login(Request $request, string $slug): JsonResponse
    {
        $tenant = Tenant::where('slug', $slug)->firstOrFail();

        if (! $tenant->isPlanPlus()) {
            return response()->json([
                'message' => 'Login de clientes disponível apenas no plano Plus.',
                'status'  => 403,
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'email'    => 'required|email',
            'password' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Erro de validação.',
                'errors'  => $validator->errors(),
                'status'  => 422,
            ], 422);
        }

        $credentials = [
            'email'    => strtolower(trim($request->email)),
            'password' => $request->password,
        ];

        if (! auth('customer')->attempt($credentials)) {
            return response()->json([
                'message' => 'Credenciais inválidas.',
                'status'  => 401,
            ], 401);
        }

        $customer = auth('customer')->user();

        if (! $customer->isActive()) {
            auth('customer')->logout();
            return response()->json([
                'message' => 'Conta desativada.',
                'status'  => 403,
            ], 403);
        }

        if ($request->hasSession()) {
            $request->session()->regenerate();
        }

        return response()->json([
            'data' => [
                'id'    => $customer->id,
                'name'  => $customer->name,
                'email' => $customer->email,
                'phone' => $customer->phone,
            ],
            'message' => 'Login realizado com sucesso!',
            'status'  => 200,
        ]);
    }

    /**
     * Logout do cliente.
     * POST /api/{slug}/auth/logout
     */
    public function logout(Request $request): JsonResponse
    {
        auth('customer')->logout();

        if ($request->hasSession()) {
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return response()->json([
            'message' => 'Logout realizado com sucesso.',
            'status'  => 200,
        ]);
    }

    /**
     * Dados do cliente autenticado.
     * GET /api/{slug}/auth/me
     */
    public function me(Request $request): JsonResponse
    {
        $customer = auth('customer')->user();

        if (!$customer) {
            return response()->json([
                'message' => 'Cliente não autenticado.',
                'status'  => 401,
            ], 401);
        }

        return response()->json([
            'data' => [
                'id'                => $customer->id,
                'name'              => $customer->name,
                'email'             => $customer->email,
                'phone'             => $customer->phone,
                'cpf'               => $customer->cpf,
                'email_verified_at' => $customer->email_verified_at,
                'active'            => $customer->active,
            ],
            'message' => 'Dados do cliente.',
            'status'  => 200,
        ]);
    }

    /**
     * Solicitar redefinição de senha por email.
     * POST /api/{slug}/auth/esqueci-senha
     */
    public function esqueciSenha(Request $request, string $slug): JsonResponse
    {
        Tenant::where('slug', $slug)->where('active', true)->firstOrFail();

        $validator = Validator::make($request->all(), [
            'email' => 'required|email',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Erro de validação.',
                'errors'  => $validator->errors(),
                'status'  => 422,
            ], 422);
        }

        $email = strtolower(trim($request->email));
        $customer = Customer::whereRaw('LOWER(email) = ?', [$email])->first();

        if ($customer) {
            $token = Password::broker('customers')->createToken($customer);
            $customer->notify(new CustomerResetPassword($token, $slug));
        }

        Log::info('[CustomerAuth] Reset de senha solicitado', ['ip' => $request->ip()]);

        return response()->json([
            'message' => 'Se o email estiver cadastrado, você receberá um link para redefinir sua senha.',
            'status'  => 200,
        ]);
    }

    /**
     * Redefinir senha com token.
     * POST /api/{slug}/auth/resetar-senha
     */
    public function resetarSenha(Request $request, string $slug): JsonResponse
    {
        Tenant::where('slug', $slug)->where('active', true)->firstOrFail();

        $validator = Validator::make($request->all(), [
            'email'    => 'required|email',
            'token'    => 'required|string',
            'password' => 'required|string|min:8|confirmed',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Erro de validação.',
                'errors'  => $validator->errors(),
                'status'  => 422,
            ], 422);
        }

        $status = Password::broker('customers')->reset(
            array_merge(
                $request->only('password', 'password_confirmation', 'token'),
                ['email' => strtolower(trim($request->email))],
            ),
            function (Customer $customer, string $password) {
                $customer->forceFill(['password' => Hash::make($password)])->save();
                $customer->tokens()->delete();
                DB::table('sessions')->where('user_id', $customer->id)->delete();
            }
        );

        if ($status === Password::PASSWORD_RESET) {
            Log::info('[CustomerAuth] Senha redefinida com sucesso', ['email' => $request->email]);
            return response()->json([
                'message' => 'Senha redefinida com sucesso!',
                'status'  => 200,
            ]);
        }

        Log::warning('[CustomerAuth] Falha ao redefinir senha', [
            'status' => $status,
            'ip'     => $request->ip(),
        ]);

        return response()->json([
            'message' => 'Não foi possível redefinir a senha. Solicite um novo link.',
            'status'  => 422,
        ], 422);
    }
}
