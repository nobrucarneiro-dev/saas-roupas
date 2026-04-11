<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\Invitation;
use App\Models\User;
use Illuminate\Auth\Events\Registered;
use Illuminate\Auth\Events\Verified;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rules\Password as PasswordRule;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    /**
     * POST /api/auth/login
     * Valida email+password. Auth::attempt(). Regenera sessão.
     * Retorna user+role+tenant. 401 se falhar.
     */
    public function login(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Dados inválidos',
                'errors' => $validator->errors(),
            ], 422);
        }

        $credentials = $request->only('email', 'password');

        if (!Auth::attempt($credentials)) {
            return response()->json([
                'message' => 'Credenciais inválidas',
            ], 401);
        }

        $request->session()->regenerate();

        $user = Auth::user();
        $user->load('tenant');

        return response()->json([
            'user' => $user,
            'role' => $user->role,
            'tenant' => $user->tenant,
        ], 200);
    }

    /**
     * POST /api/auth/logout
     * Auth::guard('web')->logout(). Invalida sessão. Retorna 204.
     */
    public function logout(Request $request): JsonResponse
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(null, 204);
    }

    /**
     * GET /api/auth/me [auth:sanctum]
     * Retorna auth()->user() com tenant carregado.
     */
    public function me(Request $request): JsonResponse
    {
        $user = auth()->user();
        $user->load('tenant');

        return response()->json([
            'user' => $user,
            'role' => $user->role,
            'tenant' => $user->tenant,
        ], 200);
    }

    /**
     * POST /api/auth/esqueci-senha
     * Valida email. Password::sendResetLink(). Retorna 200 ou 422.
     */
    public function esqueciSenha(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'email' => ['required', 'email'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'E-mail inválido',
                'errors' => $validator->errors(),
            ], 422);
        }

        $status = Password::sendResetLink(
            $request->only('email')
        );

        if ($status === Password::RESET_LINK_SENT) {
            return response()->json([
                'message' => 'Link de recuperação enviado para o e-mail.',
            ], 200);
        }

        return response()->json([
            'message' => 'Não foi possível enviar o link de recuperação.',
        ], 422);
    }

    /**
     * POST /api/auth/resetar-senha
     * Recebe token+email+password+password_confirmation. Password::reset(). 200 ou 422.
     */
    public function resetarSenha(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'token' => ['required', 'string'],
            'email' => ['required', 'email'],
            'password' => ['required', 'confirmed', PasswordRule::defaults()],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Dados inválidos',
                'errors' => $validator->errors(),
            ], 422);
        }

        $status = Password::reset(
            $request->only('email', 'password', 'password_confirmation', 'token'),
            function ($user, $password) {
                $user->forceFill([
                    'password' => Hash::make($password),
                ])->save();

                // Invalida todos os tokens de API
                $user->tokens()->delete();
            }
        );

        if ($status === Password::PASSWORD_RESET) {
            return response()->json([
                'message' => 'Senha redefinida com sucesso.',
            ], 200);
        }

        return response()->json([
            'message' => 'Não foi possível redefinir a senha.',
        ], 422);
    }

    /**
     * GET /api/auth/verificar-email/{id}/{hash}
     * Verifica hash. Marca email_verified_at. Redireciona FRONTEND_URL/painel.
     */
    public function verificarEmail(Request $request): \Illuminate\Http\RedirectResponse
    {
        $user = User::findOrFail($request->route('id'));

        if (!hash_equals(
            (string) $request->route('hash'),
            sha1($user->getEmailForVerification())
        )) {
            return redirect(config('app.frontend_url') . '/painel?email_verification=failed');
        }

        if ($user->hasVerifiedEmail()) {
            return redirect(config('app.frontend_url') . '/painel?email_verification=already_verified');
        }

        if ($user->markEmailAsVerified()) {
            event(new Verified($user));
        }

        return redirect(config('app.frontend_url') . '/painel?email_verification=success');
    }

    /**
     * POST /api/auth/aceitar-convite
     * Recebe token+name+password. Busca Invitation. Verifica expires_at e accepted_at null.
     * Cria User com role e tenant_id da invitation. Marca accepted_at. Auth::login(). Retorna user+201.
     */
    public function aceitarConvite(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'token' => ['required', 'string', 'exists:invitations,token'],
            'name' => ['required', 'string', 'max:255'],
            'password' => ['required', 'confirmed', PasswordRule::defaults()],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Dados inválidos',
                'errors' => $validator->errors(),
            ], 422);
        }

        $invitation = Invitation::where('token', $request->token)->first();

        if (!$invitation) {
            return response()->json([
                'message' => 'Convite não encontrado.',
            ], 404);
        }

        if ($invitation->accepted_at !== null) {
            return response()->json([
                'message' => 'Convite já foi aceito.',
            ], 422);
        }

        if ($invitation->expires_at && $invitation->expires_at->isPast()) {
            return response()->json([
                'message' => 'Convite expirado.',
            ], 422);
        }

        // Cria o usuário
        $user = User::create([
            'name' => $request->name,
            'email' => $invitation->email,
            'password' => Hash::make($request->password),
            'role' => $invitation->role,
            'tenant_id' => $invitation->tenant_id,
            'email_verified_at' => now(), // Marca como verificado automaticamente
        ]);

        // Marca o convite como aceito
        $invitation->update([
            'accepted_at' => now(),
        ]);

        // Faz login automático
        Auth::login($user);
        $request->session()->regenerate();

        $user->load('tenant');

        return response()->json([
            'user' => $user,
            'role' => $user->role,
            'tenant' => $user->tenant,
        ], 201);
    }

    /**
     * POST /api/auth/trocar-senha [auth:sanctum]
     * Recebe senha_atual+nova_senha+confirmacao.
     * Hash::check(). Atualiza password. tokens()->delete(). Regenera sessão. Retorna 200.
     */
    public function trocarSenha(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'senha_atual' => ['required', 'string'],
            'nova_senha' => ['required', 'confirmed', PasswordRule::defaults()],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Dados inválidos',
                'errors' => $validator->errors(),
            ], 422);
        }

        $user = auth()->user();

        if (!Hash::check($request->senha_atual, $user->password)) {
            return response()->json([
                'message' => 'Senha atual incorreta.',
            ], 422);
        }

        $user->update([
            'password' => Hash::make($request->nova_senha),
        ]);

        // Invalida todos os tokens de API
        $user->tokens()->delete();

        // Regenera a sessão
        $request->session()->regenerate();

        return response()->json([
            'message' => 'Senha alterada com sucesso.',
        ], 200);
    }

    /**
     * POST /api/auth/cadastro
     * Cadastro público para tenant_owner (criar tenant + usuário)
     */
    public function cadastro(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'confirmed', PasswordRule::defaults()],
            'tenant_name' => ['required', 'string', 'max:255'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Dados inválidos',
                'errors' => $validator->errors(),
            ], 422);
        }

        // Cria o tenant
        $tenant = \App\Models\Tenant::create([
            'name' => $request->tenant_name,
            'slug' => \Illuminate\Support\Str::slug($request->tenant_name),
            'status' => 'active',
        ]);

        // Cria o usuário como tenant_owner
        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => Hash::make($request->password),
            'role' => 'tenant_owner',
            'tenant_id' => $tenant->id,
        ]);

        event(new Registered($user));

        // Faz login automático
        Auth::login($user);
        $request->session()->regenerate();

        $user->load('tenant');

        return response()->json([
            'user' => $user,
            'role' => $user->role,
            'tenant' => $user->tenant,
        ], 201);
    }
}
