<?php

use App\Http\Controllers\Admin\InvitationController as AdminInvitationController;
use App\Http\Controllers\Admin\MetricasController as AdminMetricasController;
use App\Http\Controllers\Admin\TenantController as AdminTenantController;
use App\Http\Controllers\Admin\UserController as AdminUserController;
use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\Painel\AnalyticsController;
use App\Http\Controllers\Painel\EquipeController;
use App\Http\Controllers\Painel\ImagemController;
use App\Http\Controllers\Painel\LojaController;
use App\Http\Controllers\Painel\PedidoController;
use App\Http\Controllers\Painel\ProdutoController;
use App\Http\Controllers\Publico\CatalogoController;
use App\Http\Controllers\Publico\EventoController;
use App\Http\Controllers\Publico\LojaPublicaController;
use App\Http\Controllers\Publico\PedidoPublicoController;
use Illuminate\Support\Facades\Route;

Route::get('/health', fn () => response()->json(['status' => 'ok']));

/*
|--------------------------------------------------------------------------
| Auth — sem autenticação
|--------------------------------------------------------------------------
*/
Route::prefix('auth')->name('auth.')->group(function () {
    Route::post('/login', [AuthController::class, 'login'])->name('login');
    Route::post('/logout', [AuthController::class, 'logout'])->name('logout');
    Route::get('/me', [AuthController::class, 'me'])->middleware('auth:sanctum')->name('me');
    Route::post('/esqueci-senha', [AuthController::class, 'esqueciSenha'])->name('esqueci-senha');
    Route::post('/resetar-senha', [AuthController::class, 'resetarSenha'])->name('resetar-senha');
    // Route::get('/verificar-email/{id}/{hash}', [AuthController::class, 'verificarEmail'])->name('verification.verify');

    Route::get('/verificar-email/{id}/{hash}', [AuthController::class, 'verificarEmail'])
        ->middleware(['signed'])
        ->name('verification.verify');
        
        // adicionar dentro do grupo auth, sem middleware
    Route::post('/aceitar-convite', [AuthController::class, 'aceitarConvite'])
        ->name('aceitar-convite');

    Route::post('/cadastro', [AuthController::class, 'cadastro'])
        ->name('cadastro');

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/trocar-senha', [AuthController::class, 'trocarSenha'])->name('trocar-senha');
    });
});

/*
|--------------------------------------------------------------------------
| Painel — tenant_owner e tenant_member
|--------------------------------------------------------------------------
*/
Route::prefix('painel')->name('painel.')->middleware(['auth:sanctum', 'role:tenant_owner,tenant_member'])->group(function () {
    Route::get('/loja', [LojaController::class, 'show'])->name('loja.show');

    // Produtos — tenant_owner e tenant_member
    Route::get('/produtos', [ProdutoController::class, 'index'])->name('produtos.index');
    Route::post('/produtos', [ProdutoController::class, 'store'])->name('produtos.store');
    Route::get('/produtos/{id}', [ProdutoController::class, 'show'])->name('produtos.show');
    Route::put('/produtos/{id}', [ProdutoController::class, 'update'])->name('produtos.update');
    Route::delete('/produtos/{id}', [ProdutoController::class, 'destroy'])->name('produtos.destroy');

    // Upload de imagens para o R2
    Route::post('/imagens', [ImagemController::class, 'store'])->name('imagens.store');

    // Pedidos — tenant_owner e tenant_member
    Route::get('/pedidos', [PedidoController::class, 'index'])->name('pedidos.index');
    Route::put('/pedidos/{id}/status', [PedidoController::class, 'updateStatus'])->name('pedidos.update-status');

    Route::middleware('role:tenant_owner')->group(function () {
        Route::put('/loja', [LojaController::class, 'update'])->name('loja.update');

        // Analytics — tenant_owner apenas
        Route::get('/analytics', [AnalyticsController::class, 'index'])->name('analytics.index');

        // Equipe — tenant_owner apenas
        Route::get('/equipe', [EquipeController::class, 'index'])->name('equipe.index');
        Route::post('/equipe/convidar', [EquipeController::class, 'convidar'])->name('equipe.convidar');
        Route::delete('/equipe/{id}', [EquipeController::class, 'remover'])->name('equipe.remover');
    });
});

/*
|--------------------------------------------------------------------------
| Admin — super_admin apenas
|--------------------------------------------------------------------------
*/
Route::prefix('admin')->name('admin.')->middleware(['auth:sanctum', 'role:super_admin'])->group(function () {
    Route::get('/tenants', [AdminTenantController::class, 'index'])->name('tenants.index');
    Route::post('/tenants', [AdminTenantController::class, 'store'])->name('tenants.store');
    Route::get('/tenants/{tenant}', [AdminTenantController::class, 'show'])->name('tenants.show');
    Route::put('/tenants/{tenant}', [AdminTenantController::class, 'update'])->name('tenants.update');
    Route::put('/tenants/{tenant}/status', [AdminTenantController::class, 'updateStatus'])->name('tenants.update-status');
    Route::get('/tenants/{tenant}/usuarios', [AdminUserController::class, 'index'])->name('tenants.usuarios.index');
    Route::post('/convidar', [AdminInvitationController::class, 'convidar'])->name('convidar');
    Route::get('/metricas', [AdminMetricasController::class, 'index'])->name('metricas.index');
    Route::delete('/usuarios/{user}/sessoes', [AdminUserController::class, 'destroySessoes'])->name('usuarios.sessoes.destroy');
});

/*
|--------------------------------------------------------------------------
| Loja Pública — sem autenticação
| ATENÇÃO: deve ficar após todas as rotas prefixadas para não conflitar
|--------------------------------------------------------------------------
*/
Route::get('/{slug}', [LojaPublicaController::class, 'show'])->name('publico.loja.show');
Route::get('/{slug}/produtos', [CatalogoController::class, 'index'])->name('publico.catalogo.index');
Route::get('/{slug}/produtos/{produtoSlug}', [CatalogoController::class, 'show'])->name('publico.catalogo.show');
Route::post('/{slug}/pedidos', [PedidoPublicoController::class, 'store'])->name('publico.pedidos.store');
Route::post('/{slug}/eventos', [EventoController::class, 'store'])->name('publico.eventos.store');
