<?php

namespace App\Http\Controllers\Painel;

use App\Http\Controllers\Controller;
use App\Http\Requests\Painel\StoreConviteRequest;
use App\Http\Resources\UserResource;
use App\Models\Invitation;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;

class EquipeController extends Controller
{
    public function index(): JsonResponse
    {
        $tenant = auth()->user()->tenant;

        $membros = User::where('tenant_id', $tenant->id)
            ->where('role', '!=', 'super_admin')
            ->orderBy('name')
            ->get();

        $convitesPendentes = Invitation::where('tenant_id', $tenant->id)
            ->pending()
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(fn ($convite) => [
                'id'         => $convite->id,
                'email'      => $convite->email,
                'role'       => $convite->role,
                'expires_at' => $convite->expires_at->toIso8601String(),
                'created_at' => $convite->created_at?->toIso8601String(),
            ]);

        return response()->json([
            'data' => [
                'membros'           => UserResource::collection($membros),
                'convites_pendentes' => $convitesPendentes,
            ],
            'message' => 'Equipe carregada com sucesso.',
            'status'  => 200,
        ]);
    }

    public function convidar(StoreConviteRequest $request): JsonResponse
    {
        $user   = auth()->user();
        $tenant = $user->tenant;

        if (User::where('email', $request->email)->exists()) {
            return response()->json([
                'data'    => null,
                'message' => 'Este e-mail já possui uma conta na plataforma.',
                'status'  => 422,
            ], 422);
        }

        $convitePendente = Invitation::where('tenant_id', $tenant->id)
            ->where('email', $request->email)
            ->pending()
            ->first();

        if ($convitePendente) {
            return response()->json([
                'data'    => null,
                'message' => 'Já existe um convite pendente para este e-mail.',
                'status'  => 422,
            ], 422);
        }

        $invitation = Invitation::create([
            'tenant_id'  => $tenant->id,
            'email'      => $request->email,
            'role'       => $request->role,
            'token'      => Str::random(64),
            'expires_at' => now()->addHours(48),
        ]);

        $inviteUrl = config('app.frontend_url') . '/convite?token=' . $invitation->token;

        try {
            Mail::to($invitation->email)->send(
                new \App\Mail\ConviteColaboradorMail($invitation, $tenant, $inviteUrl)
            );
        } catch (\Throwable) {
            Log::warning('Falha ao enviar e-mail de convite de equipe', [
                'invitation_id' => $invitation->id,
                'email'         => $invitation->email,
            ]);
        }

        return response()->json([
            'data' => [
                'id'         => $invitation->id,
                'tenant_id'  => $invitation->tenant_id,
                'email'      => $invitation->email,
                'role'       => $invitation->role,
                'expires_at' => $invitation->expires_at->toIso8601String(),
                'invite_url' => $inviteUrl,
            ],
            'message' => 'Convite enviado com sucesso.',
            'status'  => 201,
        ], 201);
    }

    public function remover(string $id): JsonResponse
    {
        $user   = auth()->user();
        $tenant = $user->tenant;

        $membro = User::where('id', $id)
            ->where('tenant_id', $tenant->id)
            ->first();

        if (! $membro) {
            return response()->json([
                'data'    => null,
                'message' => 'Membro não encontrado neste tenant.',
                'status'  => 404,
            ], 404);
        }

        if ($membro->role !== 'tenant_member') {
            return response()->json([
                'data'    => null,
                'message' => 'Não é possível remover o proprietário da loja.',
                'status'  => 403,
            ], 403);
        }

        // Revogar todas as sessões e tokens antes de remover
        $membro->tokens()->delete();
        $membro->delete();

        return response()->json([
            'data'    => null,
            'message' => 'Membro removido com sucesso.',
            'status'  => 200,
        ]);
    }
}
