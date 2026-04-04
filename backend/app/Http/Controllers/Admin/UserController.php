<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class UserController extends Controller
{
    public function index(Tenant $tenant): JsonResponse
    {
        $users = User::where('tenant_id', $tenant->id)
            ->orderBy('created_at', 'desc')
            ->paginate(20);

        return response()->json([
            'data'    => UserResource::collection($users->items()),
            'meta'    => [
                'current_page' => $users->currentPage(),
                'last_page'    => $users->lastPage(),
                'per_page'     => $users->perPage(),
                'total'        => $users->total(),
            ],
            'message' => 'Usuários do tenant listados com sucesso.',
            'status'  => 200,
        ]);
    }

    public function destroySessoes(User $user): JsonResponse
    {
        // Revoga todos os personal access tokens (Sanctum Bearer)
        $user->tokens()->delete();

        // Invalida todas as sessões na tabela sessions (driver database)
        DB::table('sessions')
            ->where('user_id', $user->id)
            ->delete();

        return response()->json([
            'data'    => null,
            'message' => 'Todas as sessões do usuário foram revogadas.',
            'status'  => 200,
        ]);
    }
}
