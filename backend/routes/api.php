<?php

use App\Http\Controllers\Admin\InvitationController as AdminInvitationController;
use App\Http\Controllers\Admin\TenantController as AdminTenantController;
use App\Http\Controllers\AdminController;
use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\CheckoutController;
use App\Http\Controllers\ClienteController;
use App\Http\Controllers\FunnelEventController;
use App\Http\Controllers\LojaPublicaController;
use App\Http\Controllers\Painel\AIConteudoController;
use App\Http\Controllers\Painel\AnalyticsController;
use App\Http\Controllers\Painel\AssinaturaController;
use App\Http\Controllers\Painel\EquipeController;
use App\Http\Controllers\Painel\ImagemController;
use App\Http\Controllers\Painel\LojaController;
use App\Http\Controllers\Painel\PainelCheckoutController;
use App\Http\Controllers\Painel\PedidoController;
use App\Http\Controllers\Painel\ProdutoController;
use App\Http\Controllers\Painel\PosController;
use App\Http\Controllers\Painel\TrackedLinkController as PainelTrackedLinkController;
use App\Http\Controllers\Painel\ClienteController as PainelClienteController;
use Illuminate\Support\Facades\Route;

Route::get('/health', fn () => response()->json(['status' => 'ok']));

/*
|--------------------------------------------------------------------------
| Cliente — acompanhar pedidos (sem autenticação formal)
|--------------------------------------------------------------------------
*/
Route::prefix('cliente')->name('cliente.')->middleware('throttle:60,1')->group(function () {
    Route::get('/pedidos', [ClienteController::class, 'pedidos'])->name('pedidos.index');
    Route::get('/pedidos/{id}', [ClienteController::class, 'pedido'])->name('pedidos.show');
});

/*
|--------------------------------------------------------------------------
| Auth — sem autenticação
|--------------------------------------------------------------------------
*/
Route::prefix('auth')->name('auth.')->group(function () {
    Route::post('/login', [AuthController::class, 'login'])
        ->middleware('throttle:auth.login')
        ->name('login');

    Route::post('/logout', [AuthController::class, 'logout'])
        ->name('logout');

    Route::get('/me', [AuthController::class, 'me'])
        ->middleware('auth:sanctum')
        ->name('me');

    Route::post('/esqueci-senha', [AuthController::class, 'esqueciSenha'])
        ->middleware('throttle:5,1')
        ->name('esqueci-senha');

    Route::post('/resetar-senha', [AuthController::class, 'resetarSenha'])
        ->middleware('throttle:5,1')
        ->name('resetar-senha');

    Route::get('/verificar-email/{id}/{hash}', [AuthController::class, 'verificarEmail'])
        ->middleware(['signed'])
        ->name('verification.verify');

    Route::post('/aceitar-convite', [AuthController::class, 'aceitarConvite'])
        ->middleware('throttle:10,1')
        ->name('aceitar-convite');

    Route::post('/cadastro', [AuthController::class, 'cadastro'])
        ->middleware('throttle:5,1')
        ->name('cadastro');

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/trocar-senha', [AuthController::class, 'trocarSenha'])
            ->middleware('throttle:5,1')
            ->name('trocar-senha');

        Route::post('/logout-all', [AuthController::class, 'logoutAllDevices'])
            ->middleware('throttle:5,1')
            ->name('logout-all');
    });
});

/*
|--------------------------------------------------------------------------
| Painel — tenant_owner e tenant_member
|--------------------------------------------------------------------------
*/
Route::prefix('painel')->name('painel.')->middleware(['auth:sanctum', 'role:tenant_owner,tenant_member'])->group(function () {
    Route::get('/loja', [LojaController::class, 'show'])->name('loja.show');

    Route::get('/produtos', [ProdutoController::class, 'index'])->name('produtos.index');
    Route::post('/produtos', [ProdutoController::class, 'store'])->name('produtos.store');
    Route::get('/produtos/{id}', [ProdutoController::class, 'show'])->name('produtos.show');
    Route::put('/produtos/{id}', [ProdutoController::class, 'update'])->name('produtos.update');
    Route::post('/produtos/{id}/duplicar', [ProdutoController::class, 'duplicate'])->name('produtos.duplicate');
    Route::post('/produtos/{id}/repor-estoque', [ProdutoController::class, 'restock'])->name('produtos.restock');
    Route::delete('/produtos/{id}', [ProdutoController::class, 'destroy'])->name('produtos.destroy');

    Route::post('/imagens', [ImagemController::class, 'store'])->name('imagens.store');
    Route::post('/links-rastreaveis', [PainelTrackedLinkController::class, 'store'])->name('links.store');

    Route::get('/pdv/produtos', [PosController::class, 'products'])->name('pdv.products');
    Route::post('/pdv/vendas', [PosController::class, 'store'])->name('pdv.sales.store');

    Route::get('/pedidos', [PedidoController::class, 'index'])->name('pedidos.index');
    Route::get('/clientes', [PainelClienteController::class, 'index'])->name('clientes.index');
    Route::get('/pedidos/{id}', [PedidoController::class, 'show'])->name('pedidos.show');
    Route::put('/pedidos/{id}/status', [PedidoController::class, 'updateStatus'])->name('pedidos.update-status');
    Route::post('/pedidos/{id}/checkout', [PainelCheckoutController::class, 'store'])->name('pedidos.checkout');

    Route::middleware('role:tenant_owner')->group(function () {
        Route::put('/loja', [LojaController::class, 'update'])->name('loja.update');

        Route::get('/analytics', [AnalyticsController::class, 'index'])->name('analytics.index');
        Route::get('/assinatura', [AssinaturaController::class, 'show'])->name('assinatura.show');
        Route::post('/assinatura', [AssinaturaController::class, 'store'])->name('assinatura.store');

        Route::get('/equipe', [EquipeController::class, 'index'])->name('equipe.index');
        Route::post('/equipe/convidar', [EquipeController::class, 'convidar'])->name('equipe.convidar');
        Route::delete('/equipe/{id}', [EquipeController::class, 'destroy'])->name('equipe.destroy');

        Route::post('/conteudo/gerar', [AIConteudoController::class, 'store'])->name('conteudo.gerar');
        
        // Moderação de reviews
        Route::get('/reviews', [\App\Http\Controllers\Painel\ReviewModerationController::class, 'index'])->name('reviews.index');
        Route::put('/reviews/{id}/aprovar', [\App\Http\Controllers\Painel\ReviewModerationController::class, 'approve'])->name('reviews.approve');
        Route::delete('/reviews/{id}', [\App\Http\Controllers\Painel\ReviewModerationController::class, 'destroy'])->name('reviews.destroy');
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
    Route::get('/tenants/{id}/usuarios', [AdminController::class, 'usuarios'])->name('tenants.usuarios.index');
    Route::post('/convidar', [AdminInvitationController::class, 'convidar'])->name('convidar');
    Route::get('/metricas', [AdminController::class, 'metricas'])->name('metricas.index');
    Route::delete('/usuarios/{id}/sessoes', [AdminController::class, 'revogarSessoes'])->name('usuarios.sessoes.destroy');
});

// Webhook público — sem autenticação
Route::post('/webhook/mercadopago', [\App\Http\Controllers\WebhookController::class, 'mercadopago']);
Route::post('/webhook/mercadopago/subscription', [\App\Http\Controllers\WebhookController::class, 'subscription']);
Route::get('/links/{code}', [\App\Http\Controllers\TrackedLinkController::class, 'show'])
    ->middleware('throttle:120,1')->name('links.show');

/*
|--------------------------------------------------------------------------
| Cliente Final — Autenticação e Área do Cliente (Plano Plus)
|--------------------------------------------------------------------------
*/
// Autenticação do cliente final (sem auth)
Route::prefix('{slug}/auth')->name('customer.auth.')->group(function () {
    Route::post('/registro', [\App\Http\Controllers\CustomerAuth\CustomerAuthController::class, 'registro'])->middleware('throttle:10,1')->name('registro');
    Route::post('/login', [\App\Http\Controllers\CustomerAuth\CustomerAuthController::class, 'login'])->middleware('throttle:auth.login')->name('login');
    Route::post('/esqueci-senha', [\App\Http\Controllers\CustomerAuth\CustomerAuthController::class, 'esqueciSenha'])->middleware('throttle:5,1')->name('esqueci-senha');
    Route::post('/resetar-senha', [\App\Http\Controllers\CustomerAuth\CustomerAuthController::class, 'resetarSenha'])->middleware('throttle:5,1')->name('resetar-senha');
});

// Área autenticada do cliente final — requer Customer autenticado (não admin)
Route::prefix('{slug}')->middleware(['auth:customer', 'customer'])->group(function () {
    Route::get('/auth/me', [\App\Http\Controllers\CustomerAuth\CustomerAuthController::class, 'me'])->name('customer.auth.me');
    Route::post('/auth/logout', [\App\Http\Controllers\CustomerAuth\CustomerAuthController::class, 'logout'])->name('customer.auth.logout');

    // Endereços
    Route::prefix('minha-conta')->name('customer.')->group(function () {
        Route::get('/enderecos', [\App\Http\Controllers\CustomerArea\CustomerAddressController::class, 'index'])->name('enderecos.index');
        Route::post('/enderecos', [\App\Http\Controllers\CustomerArea\CustomerAddressController::class, 'store'])->name('enderecos.store');
        Route::put('/enderecos/{id}', [\App\Http\Controllers\CustomerArea\CustomerAddressController::class, 'update'])->name('enderecos.update');
        Route::delete('/enderecos/{id}', [\App\Http\Controllers\CustomerArea\CustomerAddressController::class, 'destroy'])->name('enderecos.destroy');

        // Pedidos (escopados por tenant via slug)
        Route::get('/pedidos', [\App\Http\Controllers\CustomerArea\CustomerOrderController::class, 'index'])->name('pedidos.index');
        Route::get('/pedidos/{id}', [\App\Http\Controllers\CustomerArea\CustomerOrderController::class, 'show'])->name('pedidos.show');
    });

    // Reviews (criar)
    Route::post('/reviews', [\App\Http\Controllers\Publico\ReviewController::class, 'store'])->name('customer.reviews.store');

});

// Checkout Mercado Pago: visitante ou cliente autenticado (plano Plus)
Route::post('/{slug}/checkout/criar-preferencia', [CheckoutController::class, 'criarPreferencia'])
    ->name('publico.checkout.criar-preferencia');

// Reviews públicos (listar)
Route::get('/{slug}/reviews', [\App\Http\Controllers\Publico\ReviewController::class, 'index'])->name('publico.reviews.index');
Route::get('/{slug}/produtos/{produtoSlug}/reviews', [\App\Http\Controllers\Publico\ReviewController::class, 'byProduct'])->name('publico.reviews.byProduct');

// Consulta CEP (público)
Route::get('/{slug}/cep/{cep}', [\App\Http\Controllers\Publico\CepController::class, 'show'])->name('publico.cep.show');

// Calcular frete (público)
Route::post('/{slug}/calcular-frete', [\App\Http\Controllers\ShippingController::class, 'calcular'])
    ->middleware('throttle:30,1')
    ->name('publico.shipping.calcular');

/*
|--------------------------------------------------------------------------
| Loja Pública — sem autenticação
|--------------------------------------------------------------------------
*/
Route::middleware('throttle:60,1')->group(function () {
    Route::get('/{slug}', [LojaPublicaController::class, 'show'])->name('publico.loja.show');
    Route::get('/{slug}/produtos', [LojaPublicaController::class, 'produtos'])->name('publico.catalogo.index');
    Route::get('/{slug}/produtos/{produtoSlug}', [LojaPublicaController::class, 'produto'])->name('publico.catalogo.show');
});

Route::post('/{slug}/pedidos', [LojaPublicaController::class, 'registrarPedido'])
    ->middleware('throttle:10,1')
    ->name('publico.pedidos.store');

Route::post('/{slug}/eventos', [LojaPublicaController::class, 'registrarEvento'])
    ->name('publico.eventos.store');

Route::post('/{slug}/funil-eventos', [FunnelEventController::class, 'store'])
    ->middleware('throttle:120,1')
    ->name('publico.funil-eventos.store');
