<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminController extends Controller
{
    public function index(): JsonResponse
    {
        $tenants = Tenant::with('subscription')->paginate(20);

        return response()->json($tenants);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'slug' => ['required', 'string', 'max:100', 'unique:tenants,slug', 'regex:/^[a-z0-9\-]+$/'],
            'whatsapp' => ['required', 'string', 'max:20'],
            'instagram' => ['nullable', 'string', 'max:100'],
        ]);

        $tenant = DB::transaction(function () use ($data) {
            $tenant = Tenant::create([
                'name' => $data['name'],
                'slug' => $data['slug'],
                'whatsapp' => $data['whatsapp'],
                'instagram' => $data['instagram'] ?? null,
                'active' => true,
            ]);

            Subscription::create([
                'tenant_id' => $tenant->id,
                'plan' => 'basic',
                'status' => 'trial',
                'expires_at' => now()->addDays(30),
            ]);

            return $tenant;
        });

        return response()->json($tenant->load('subscription'), 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $tenant = Tenant::findOrFail($id);

        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'whatsapp' => ['sometimes', 'required', 'string', 'max:20'],
            'instagram' => ['sometimes', 'nullable', 'string', 'max:100'],
        ]);

        $tenant->update($data);

        return response()->json($tenant->fresh());
    }

    public function toggleStatus(string $id): JsonResponse
    {
        $tenant = Tenant::findOrFail($id);

        $tenant->update(['active' => ! $tenant->active]);

        return response()->json($tenant->fresh());
    }

    public function usuarios(string $id): JsonResponse
    {
        $users = User::query()
            ->where('tenant_id', $id)
            ->get();

        return response()->json($users);
    }

    public function metricas(): JsonResponse
    {
        $receitaTotal = Order::sum('total');

        return response()->json([
            'data' => [
                'total_tenants' => Tenant::count(),
                'tenants_ativos' => Tenant::where('active', true)->count(),
                'total_usuarios' => User::whereIn('role', ['tenant_owner', 'tenant_member'])->count(),
                'total_pedidos' => Order::count(),
                'receita_plataforma' => (float) $receitaTotal,
            ],
            'message' => 'Métricas carregadas com sucesso.',
            'status' => 200,
        ]);
    }

    public function revogarSessoes(string $id): JsonResponse
    {
        $user = User::findOrFail($id);

        $user->tokens()->delete();

        return response()->noContent();
    }
}
