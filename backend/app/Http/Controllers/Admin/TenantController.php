<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreTenantRequest;
use App\Http\Requests\Admin\UpdateTenantRequest;
use App\Http\Resources\TenantResource;
use App\Mail\ConviteColaboradorMail;
use App\Models\Invitation;
use App\Models\Tenant;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;

class TenantController extends Controller
{
    public function index(): JsonResponse
    {
        $tenants = Tenant::with(['activeSubscription', 'owner'])
            ->orderBy('created_at', 'desc')
            ->paginate(20);

        return response()->json([
            'data'    => TenantResource::collection($tenants->items()),
            'meta'    => [
                'current_page' => $tenants->currentPage(),
                'last_page'    => $tenants->lastPage(),
                'per_page'     => $tenants->perPage(),
                'total'        => $tenants->total(),
            ],
            'message' => 'Tenants listados com sucesso.',
            'status'  => 200,
        ]);
    }

    public function show(Tenant $tenant): JsonResponse
    {
        $tenant->load(['activeSubscription', 'owner']);

        return response()->json([
            'data'    => TenantResource::make($tenant),
            'message' => 'Tenant obtido com sucesso.',
            'status'  => 200,
        ]);
    }

    public function store(StoreTenantRequest $request): JsonResponse
    {
        $tenant = Tenant::create([
            'name'      => $request->name,
            'slug'      => $request->slug,
            'whatsapp'  => $request->whatsapp,
            'instagram' => $request->instagram,
            'active'    => true,
        ]);

        $invitation = Invitation::create([
            'tenant_id'  => $tenant->id,
            'email'      => $request->owner_email,
            'role'       => 'tenant_owner',
            'token'      => Str::random(64),
            'expires_at' => now()->addHours(48),
        ]);

        $inviteUrl = config('app.frontend_url') . '/convite?token=' . $invitation->token;

        try {
            Mail::to($invitation->email)->queue(
                new ConviteColaboradorMail($invitation, $tenant, $inviteUrl)
            );
        } catch (\Throwable $e) {
            Log::warning('[Mail] Falha ao enfileirar e-mail de convite ao criar tenant', [
                'tenant_id'     => $tenant->id,
                'invitation_id' => $invitation->id,
                'email'         => $invitation->email,
                'error'         => $e->getMessage(),
            ]);
        }

        $tenant->load(['activeSubscription', 'owner']);

        return response()->json([
            'data'    => TenantResource::make($tenant),
            'message' => 'Tenant criado com sucesso. Convite enviado para ' . $request->owner_email . '.',
            'status'  => 201,
        ], 201);
    }

    public function update(UpdateTenantRequest $request, Tenant $tenant): JsonResponse
    {
        $tenant->update($request->only(['name', 'whatsapp', 'instagram']));

        $tenant->load(['activeSubscription', 'owner']);

        return response()->json([
            'data'    => TenantResource::make($tenant),
            'message' => 'Tenant atualizado com sucesso.',
            'status'  => 200,
        ]);
    }

    public function updateStatus(Tenant $tenant): JsonResponse
    {
        $tenant->update(['active' => ! $tenant->active]);

        $novoStatus = $tenant->active ? 'ativado' : 'suspenso';

        return response()->json([
            'data'    => TenantResource::make($tenant),
            'message' => "Tenant {$novoStatus} com sucesso.",
            'status'  => 200,
        ]);
    }
}
