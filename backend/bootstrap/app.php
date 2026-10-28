<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $trustedProxies = array_values(array_filter(array_map(
            'trim',
            explode(',', (string) env('TRUSTED_PROXIES', '127.0.0.1'))
        )));

        $middleware->trustProxies(at: $trustedProxies, headers: \Illuminate\Http\Request::HEADER_X_FORWARDED_FOR |
            \Illuminate\Http\Request::HEADER_X_FORWARDED_HOST |
            \Illuminate\Http\Request::HEADER_X_FORWARDED_PORT |
            \Illuminate\Http\Request::HEADER_X_FORWARDED_PROTO |
            \Illuminate\Http\Request::HEADER_X_FORWARDED_PREFIX);

        $middleware->statefulApi();

        $middleware->alias([
            'role'        => \App\Http\Middleware\CheckRole::class,
            'plus'        => \App\Http\Middleware\EnsurePlusPlan::class,
            'user.active' => \App\Http\Middleware\EnsureUserIsActive::class,
            'customer'    => \App\Http\Middleware\EnsureAuthenticatedCustomer::class,
        ]);

        // Aplica security headers em todas as respostas da API
        $middleware->appendToGroup('api', \App\Http\Middleware\SecurityHeaders::class);

        // Verifica se o usuário autenticado ainda está ativo a cada request
        $middleware->appendToGroup('api', \App\Http\Middleware\EnsureUserIsActive::class);

        // Excluir rotas públicas, webhooks e rotas de customer da verificação CSRF
        $middleware->validateCsrfTokens(except: [
            'api/webhook/mercadopago',
            'api/webhook/mercadopago/subscription',
            'api/auth/login',
            'api/auth/cadastro',
            'api/auth/esqueci-senha',
            'api/auth/resetar-senha',
            'api/auth/aceitar-convite',
            'api/*/eventos',
            'api/*/funil-eventos',
            'api/*/pedidos',
            'api/*/auth/registro',
            'api/*/auth/login',
            'api/*/auth/logout',
            'api/*/checkout/*',
            'api/*/minha-conta/*',
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        //
    })->create();
