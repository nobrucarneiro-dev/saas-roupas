<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\AceitarConviteRequest;
use App\Http\Requests\Auth\CadastroRequest;
use App\Http\Requests\Auth\EsqueciSenhaRequest;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\ResetarSenhaRequest;
use App\Http\Requests\Auth\TrocarSenhaRequest;
use App\Http\Resources\UserResource;
use App\Models\Invitation;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Auth\Events\Verified;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;

class AuthController extends Controller
{
    public function login(LoginRequest $request): JsonResponse
    {
        if (! Auth::attempt($request->only('email', 'password'))) {
            return response()->json([
                'data'    => null,
                'message' => 'Credenciais inválidas.',
                'status'  => 401,
            ], 401);
        }

        $user = Auth::user();

        if (! $user->active) {
            Auth::logout();

            return response()->json([
                'data'    => null,
                'message' => 'Conta desativada. Entre em contato com o suporte.',
                'status'  => 403,
            ], 403);
        }

        $request->session()->regenerate();

        return response()->json([
            'data'    => UserResource::make($user->load('tenant')),
            'message' => 'Login realizado com sucesso.',
            'status'  => 200,
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        Auth::guard('web')->logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json([
            'data'    => null,
            'message' => 'Logout realizado com sucesso.',
            'status'  => 200,
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'data'    => UserResource::make($request->user()->load('tenant')),
            'message' => 'Usuário autenticado.',
            'status'  => 200,
        ]);
    }

    public function esqueciSenha(EsqueciSenhaRequest $request): JsonResponse
    {
        $status = Password::sendResetLink(
            $request->only('email')
        );

        if ($status === Password::RESET_LINK_SENT) {
            return response()->json([
                'data'    => null,
                'message' => 'Se este e-mail estiver cadastrado, você receberá um link de redefinição em breve.',
                'status'  => 200,
            ]);
        }

        return response()->json([
            'data'    => null,
            'message' => 'Se este e-mail estiver cadastrado, você receberá um link de redefinição em breve.',
            'status'  => 200,
        ]);
    }

    public function resetarSenha(ResetarSenhaRequest $request): JsonResponse
    {
        $status = Password::reset(
            [
                'email'                 => $request->email,
                'password'              => $request->nova_senha,
                'password_confirmation' => $request->nova_senha_confirmation,
                'token'                 => $request->token,
            ],
            function ($user, $password) {
                $user->forceFill([
                    'password'       => Hash::make($password),
                    'remember_token' => Str::random(60),
                ])->save();

                event(new PasswordReset($user));
            }
        );

        if ($status === Password::PASSWORD_RESET) {
            return response()->json([
                'data'    => null,
                'message' => 'Senha redefinida com sucesso. Faça login com sua nova senha.',
                'status'  => 200,
            ]);
        }

        return response()->json([
            'data'    => null,
            'message' => 'Token inválido ou expirado. Solicite um novo link de redefinição.',
            'status'  => 422,
        ], 422);
    }

    public function trocarSenha(TrocarSenhaRequest $request): JsonResponse
    {
        $user = $request->user();

        if (! Hash::check($request->senha_atual, $user->password)) {
            return response()->json([
                'data'    => null,
                'message' => 'A senha atual informada está incorreta.',
                'status'  => 422,
            ], 422);
        }

        $user->forceFill([
            'password'       => Hash::make($request->nova_senha),
            'remember_token' => Str::random(60),
        ])->save();

        // Invalida todos os tokens Bearer (Sanctum) do usuário
        $user->tokens()->delete();

        // Invalida todas as outras sessões ativas no banco (exceto a atual)
        DB::table('sessions')
            ->where('user_id', $user->getKey())
            ->where('id', '!=', $request->session()->getId())
            ->delete();

        $request->session()->regenerateToken();

        return response()->json([
            'data'    => null,
            'message' => 'Senha alterada com sucesso. As outras sessões foram encerradas.',
            'status'  => 200,
        ]);
    }

    public function aceitarConvite(AceitarConviteRequest $request): JsonResponse
    {
        $invitation = Invitation::where('token', $request->token)
            ->pending()
            ->first();

        if (! $invitation) {
            return response()->json([
                'data'    => null,
                'message' => 'Convite inválido ou expirado.',
                'status'  => 422,
            ], 422);
        }

        if (User::where('email', $invitation->email)->exists()) {
            return response()->json([
                'data'    => null,
                'message' => 'Este e-mail já possui uma conta na plataforma.',
                'status'  => 422,
            ], 422);
        }

        $user = User::create([
            'name'              => $request->name,
            'email'             => $invitation->email,
            'password'          => Hash::make($request->password),
            'role'              => $invitation->role,
            'tenant_id'         => $invitation->tenant_id,
            'active'            => true,
            'email_verified_at' => now(),
        ]);

        $invitation->update(['accepted_at' => now()]);

        Auth::login($user);
        $request->session()->regenerate();

        return response()->json([
            'data'    => UserResource::make($user->load('tenant')),
            'message' => 'Convite aceito com sucesso. Bem-vindo!',
            'status'  => 201,
        ], 201);
    }

    public function cadastro(CadastroRequest $request): JsonResponse
    {
        $tenant = DB::transaction(function () use ($request) {
            $tenant = Tenant::create([
                'name'     => $request->loja_nome,
                'slug'     => $request->loja_slug,
                'whatsapp' => $request->whatsapp,
                'instagram'=> $request->instagram ?? '',
                'active'   => true,
            ]);

            $user = User::create([
                'name'              => $request->name,
                'email'             => $request->email,
                'password'          => Hash::make($request->password),
                'role'              => 'tenant_owner',
                'tenant_id'         => $tenant->id,
                'active'            => true,
                'email_verified_at' => now(),
            ]);

            Subscription::create([
                'tenant_id'  => $tenant->id,
                'plan'       => 'basic',
                'status'     => 'trial',
                'expires_at' => now()->addDays(14),
            ]);

            return $tenant->load('owner');
        });

        $user = $tenant->owner;
        Auth::login($user);
        $request->session()->regenerate();

        return response()->json([
            'data'    => UserResource::make($user->load('tenant')),
            'message' => 'Cadastro realizado com sucesso. Bem-vindo!',
            'status'  => 201,
        ], 201);
    }

    public function verificarEmail(Request $request, string $id, string $hash): RedirectResponse
    {
        $user = User::findOrFail($id);

        if (! hash_equals(sha1($user->getEmailForVerification()), $hash)) {
            return redirect(config('app.frontend_url') . '/login?erro=link-invalido');
        }

        if ($user->hasVerifiedEmail()) {
            return redirect(config('app.frontend_url') . '/painel');
        }

        $user->markEmailAsVerified();
        event(new Verified($user));

        return redirect(config('app.frontend_url') . '/painel?email-verificado=1');
    }
}
