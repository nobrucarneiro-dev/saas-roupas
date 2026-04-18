<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreAdminConviteRequest;
use App\Models\Invitation;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Str;

class InvitationController extends Controller
{
    public function convidar(StoreAdminConviteRequest $request): JsonResponse
    {
        $tenant = Tenant::findOrFail($request->tenant_id);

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
                'message' => 'Já existe um convite pendente para este e-mail neste tenant.',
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

        // Envio de e-mail — falha silenciosamente se mail não estiver configurado
        try {
            \Illuminate\Support\Facades\Mail::to($invitation->email)->queue(
                new \App\Mail\ConviteColaboradorMail($invitation, $tenant, $inviteUrl)
            );
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning('[Mail] Falha ao enfileirar e-mail de convite', [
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
                'expires_at' => $invitation->expires_at,
                'invite_url' => $inviteUrl,
            ],
            'message' => 'Convite enviado com sucesso.',
            'status'  => 201,
        ], 201);
    }
}
