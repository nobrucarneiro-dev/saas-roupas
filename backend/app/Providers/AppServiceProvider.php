<?php

namespace App\Providers;

use App\Contracts\PaymentProvider;
use App\Services\MercadoPagoService;
use App\Services\MockPaymentProvider;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(PaymentProvider::class, function () {
            return match (config('services.payment.provider', 'mercadopago')) {
                'mock'  => new MockPaymentProvider(),
                default => new MercadoPagoService(),
            };
        });
    }

    public function boot(): void
    {
        // Rate limiter composto para login: por IP + por email
        // Impede credential stuffing e brute-force mesmo com IPs rotativos
        RateLimiter::for('auth.login', function (Request $request) {
            return [
                Limit::perMinute(10)->by('ip:' . $request->ip()),
                Limit::perMinute(5)->by('email:' . Str::lower($request->input('email', ''))),
            ];
        });
    }
}
