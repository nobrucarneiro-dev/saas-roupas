<?php

namespace App\Http\Controllers\Painel;

use App\Http\Controllers\Controller;
use App\Http\Requests\Painel\StoreConviteRequest;
use App\Http\Resources\UserResource;
use App\Models\Invitation;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;

class EquipeController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $tenantId = $request->user()->tenant_id;

        $membros = User::where('tenant_id', $tenantId)
            ->whereIn('role', ['tenant_owner', 'tenant_member'])
            ->orderBy('name')
            ->get();

        $convitesPendentes = Invitation::where('tenant_id', $tenantId)
            ->pending()
            ->orderByDesc('created_at')
            ->get(['id', 'tenant_id', 'email', 'role', 'expires_at', 'created_at']);

        return response()->json([
            'data'    => [
                'membros' => UserResource::collection($membros),
                'convites_pendentes' => $convitesPendentes,
            ],
            'message' => 'Equipe carregada com sucesso.',
            'status'  => 200,
        ]);
    }

    public function convidar(StoreConviteRequest $request): JsonResponse
    {
        $user = $request->user();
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
            'role'       => 'tenant_member',
            'token'      => (string) Str::uuid(),
            'expires_at' => now()->addHours(48),
        ]);

        $inviteUrl = config('app.frontend_url') . '/convite?token=' . $invitation->token;

        try {
            Mail::to($invitation->email)->queue(
                new \App\Mail\ConviteColaboradorMail($invitation, $tenant, $inviteUrl)
            );
        } catch (\Throwable $e) {
            Log::warning('[Mail] Falha ao enfileirar e-mail de convite de equipe', [
                'invitation_id' => $invitation->id,
                'email'         => $invitation->email,
                'error'         => $e->getMessage(),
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

    public function destroy(Request $request, string $id): JsonResponse
    {
        $tenantId = $request->user()->tenant_id;

        $membro = User::where('id', $id)
            ->where('tenant_id', $tenantId)
            ->where('role', 'tenant_member')
            ->firstOrFail();

        $membro->tokens()->delete();
        $membro->delete();

        return response()->json(null, 204);
    }
}
