<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\CadastroRequest;
use App\Models\Invitation;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use App\Jobs\SendVerificationEmailJob;
use Illuminate\Auth\Events\Verified;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rules\Password as PasswordRule;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    /**
     * POST /api/auth/login
     */
    public function login(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'email'    => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Dados inválidos',
                'errors'  => $validator->errors(),
            ], 422);
        }

        // Normaliza email antes de tentar autenticação
        $credentials = [
            'email'    => strtolower(trim($request->email)),
            'password' => $request->password,
        ];

        if (!Auth::attempt($credentials)) {
            Log::warning('[Auth] Login falhou', [
                'email' => $credentials['email'],
                'ip'    => $request->ip(),
            ]);

            return response()->json([
                'message' => 'Credenciais inválidas',
            ], 401);
        }

        $user = Auth::user();

        // Bloqueia usuários suspensos sem revelar o motivo real
        if (!$user->active) {
            Auth::logout();

            Log::warning('[Auth] Login bloqueado — usuário inativo', [
                'user_id' => $user->id,
                'ip'      => $request->ip(),
            ]);

            return response()->json([
                'message' => 'Credenciais inválidas',
            ], 401);
        }

        if ($request->hasSession()) {
            $request->session()->regenerate();
        }
        $user->load('tenant');

        Log::info('[Auth] Login bem-sucedido', [
            'user_id' => $user->id,
            'role'    => $user->role,
            'ip'      => $request->ip(),
        ]);

        return response()->json([
            'user'   => $user,
            'role'   => $user->role,
            'tenant' => $user->tenant,
        ], 200);
    }

    /**
     * POST /api/auth/logout
     */
    public function logout(Request $request): JsonResponse
    {
        Auth::guard('web')->logout();
        if ($request->hasSession()) {
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return response()->json(null, 204);
    }

    /**
     * GET /api/auth/me [auth:sanctum]
     */
    public function me(Request $request): JsonResponse
    {
        $user = auth()->user();
        $user->load('tenant');

        return response()->json([
            'user'   => $user,
            'role'   => $user->role,
            'tenant' => $user->tenant,
        ], 200);
    }

    /**
     * POST /api/auth/esqueci-senha
     *
     * Sempre retorna 200 independente de o email existir,
     * evitando enumeração de usuários cadastrados.
     */
    public function esqueciSenha(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'email' => ['required', 'email'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'E-mail inválido',
                'errors'  => $validator->errors(),
            ], 422);
        }

        // Dispara em background — não revela se o email existe ou não
        Password::sendResetLink([
            'email' => strtolower(trim($request->email)),
        ]);

        Log::info('[Auth] Reset de senha solicitado', ['ip' => $request->ip()]);

        return response()->json([
            'message' => 'Se este e-mail estiver cadastrado, você receberá um link em breve.',
        ], 200);
    }

    /**
     * POST /api/auth/resetar-senha
     */
    public function resetarSenha(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'token'    => ['required', 'string'],
            'email'    => ['required', 'email'],
            'password' => ['required', 'confirmed', PasswordRule::defaults()],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Dados inválidos',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $status = Password::reset(
            array_merge(
                $request->only('email', 'password', 'password_confirmation', 'token'),
                ['email' => strtolower(trim($request->email))],
            ),
            function (User $user, string $password) {
                $user->forceFill([
                    'password' => Hash::make($password),
                ])->save();

                // Invalida todos os tokens de API e todas as sessões ativas
                $user->tokens()->delete();
                DB::table('sessions')->where('user_id', $user->id)->delete();

                Log::info('[Auth] Senha redefinida com sucesso', ['user_id' => $user->id]);
            }
        );

        if ($status === Password::PASSWORD_RESET) {
            return response()->json([
                'message' => 'Senha redefinida com sucesso.',
            ], 200);
        }

        // Mensagem genérica — não revela se token ou email são inválidos
        Log::warning('[Auth] Falha ao redefinir senha', [
            'status' => $status,
            'ip'     => $request->ip(),
        ]);

        return response()->json([
            'message' => 'Não foi possível redefinir a senha. Solicite um novo link.',
        ], 422);
    }

    /**
     * GET /api/auth/verificar-email/{id}/{hash}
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
     */
    public function aceitarConvite(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'token'    => ['required', 'string', 'exists:invitations,token'],
            'name'     => ['required', 'string', 'max:255'],
            'password' => ['required', 'confirmed', PasswordRule::defaults()],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Dados inválidos',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $invitation = Invitation::where('token', $request->token)->first();

        if (!$invitation) {
            return response()->json(['message' => 'Convite não encontrado.'], 404);
        }

        if ($invitation->accepted_at !== null) {
            return response()->json(['message' => 'Convite já foi aceito.'], 422);
        }

        if ($invitation->expires_at && $invitation->expires_at->isPast()) {
            return response()->json(['message' => 'Convite expirado.'], 422);
        }

        $user = User::create([
            'name'               => $request->name,
            'email'              => $invitation->email,
            'password'           => Hash::make($request->password),
            'role'               => $invitation->role,
            'tenant_id'          => $invitation->tenant_id,
            'email_verified_at'  => now(),
        ]);

        $invitation->update(['accepted_at' => now()]);

        Auth::login($user);
        if ($request->hasSession()) {
            $request->session()->regenerate();
        }

        $user->load('tenant');

        Log::info('[Auth] Convite aceito', [
            'user_id'   => $user->id,
            'tenant_id' => $user->tenant_id,
            'ip'        => $request->ip(),
        ]);

        return response()->json([
            'user'   => $user,
            'role'   => $user->role,
            'tenant' => $user->tenant,
        ], 201);
    }

    /**
     * POST /api/auth/trocar-senha [auth:sanctum]
     */
    public function trocarSenha(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'senha_atual' => ['required', 'string'],
            'nova_senha'  => ['required', 'confirmed', PasswordRule::defaults()],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Dados inválidos',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $user = auth()->user();

        if (!Hash::check($request->senha_atual, $user->password)) {
            Log::warning('[Auth] Tentativa de troca de senha com senha atual incorreta', [
                'user_id' => $user->id,
                'ip'      => $request->ip(),
            ]);

            return response()->json([
                'message' => 'Senha atual incorreta.',
            ], 422);
        }

        $user->update([
            'password' => Hash::make($request->nova_senha),
        ]);

        // Invalida todos os tokens e sessões de outros dispositivos;
        // recria a sessão atual para manter o usuário logado neste device
        $user->tokens()->delete();
        DB::table('sessions')->where('user_id', $user->id)->delete();
        if ($request->hasSession()) {
            $request->session()->regenerate();
        }

        Log::info('[Auth] Senha alterada com sucesso', ['user_id' => $user->id]);

        return response()->json([
            'message' => 'Senha alterada com sucesso.',
        ], 200);
    }

    /**
     * POST /api/auth/logout-all [auth:sanctum]
     * Invalida todos os tokens e sessões de todos os dispositivos.
     */
    public function logoutAllDevices(Request $request): JsonResponse
    {
        $user = auth()->user();

        $user->tokens()->delete();
        DB::table('sessions')->where('user_id', $user->id)->delete();

        Auth::guard('web')->logout();
        if ($request->hasSession()) {
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        Log::info('[Auth] Logout de todos os dispositivos', [
            'user_id' => $user->id,
            'ip'      => $request->ip(),
        ]);

        return response()->json(null, 204);
    }

    /**
     * POST /api/auth/cadastro
     * Cria tenant + subscription trial + usuário owner.
     */
    public function cadastro(CadastroRequest $request): JsonResponse
    {
        try {
            $tenant = Tenant::create([
                'name'      => $request->loja_nome,
                'slug'      => $request->loja_slug,
                'whatsapp'  => $request->whatsapp,
                'instagram' => $request->instagram ?? '',
                'business_segment' => $request->business_segment,
                'active'    => true,
            ]);
        } catch (\Illuminate\Database\QueryException $e) {
            // Captura race condition em slug duplicado (violação unique)
            if ($e->getCode() === '23000' || $e->getCode() === '23505') {
                return response()->json([
                    'message' => 'Dados inválidos',
                    'errors'  => ['loja_slug' => ['Este endereço da loja já está em uso. Tente outro.']],
                ], 422);
            }
            throw $e;
        }

        Subscription::create([
            'tenant_id'  => $tenant->id,
            'plan'       => 'basic',
            'status'     => 'trial',
            'expires_at' => now()->addDays(14),
        ]);

        $user = User::create([
            'name'      => $request->name,
            'email'     => $request->email, // já normalizado pelo CadastroRequest
            'password'  => Hash::make($request->password),
            'role'      => 'tenant_owner',
            'tenant_id' => $tenant->id,
            'active'    => true,
        ]);

        try {
            dispatch(new SendVerificationEmailJob($user));
        } catch (\Throwable $e) {
            Log::warning('[Auth] Falha ao enfileirar e-mail de verificação', [
                'user_id' => $user->id,
                'error'   => $e->getMessage(),
            ]);
        }

        Auth::login($user);
        if ($request->hasSession()) {
            $request->session()->regenerate();
        }

        $user->load('tenant');

        Log::info('[Auth] Novo cadastro', [
            'user_id'   => $user->id,
            'tenant_id' => $tenant->id,
            'slug'      => $tenant->slug,
            'ip'        => $request->ip(),
        ]);

        return response()->json([
            'user'   => $user,
            'role'   => $user->role,
            'tenant' => $user->tenant,
        ], 201);
    }
}
