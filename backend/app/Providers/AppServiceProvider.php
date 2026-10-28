<?php

namespace App\Providers;

use App\Contracts\PaymentProvider;
use App\Services\MercadoPagoService;
use App\Services\MockPaymentProvider;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\URL;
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
        ResetPassword::createUrlUsing(function ($notifiable, string $token): string {
            $frontendUrl = rtrim((string) config('app.frontend_url'), '/');

            return sprintf(
                '%s/resetar-senha?token=%s&email=%s',
                $frontendUrl,
                rawurlencode($token),
                rawurlencode($notifiable->getEmailForPasswordReset()),
            );
        });

        // Horizon dashboard — only accessible in non-production environments
        Gate::define('viewHorizon', function ($user = null) {
            return ! app()->isProduction();
        });

        // Rate limiter composto para login: por IP + por email
        // Impede credential stuffing e brute-force mesmo com IPs rotativos
        RateLimiter::for('auth.login', function (Request $request) {
            return [
                Limit::perMinute(10)->by('ip:' . $request->ip()),
                Limit::perMinute(5)->by('email:' . Str::lower($request->input('email', ''))),
            ];
        });

        // A rota de verificação está dentro do grupo name('auth.'), então
        // o nome real é 'auth.verification.verify', não 'verification.verify'.
        // Sobrescrevemos a URL gerada pelo VerifyEmail notification para usar o nome correto.
        VerifyEmail::createUrlUsing(function ($notifiable) {
            return URL::temporarySignedRoute(
                'auth.verification.verify',
                Carbon::now()->addMinutes(config('auth.verification.expire', 60)),
                [
                    'id'   => $notifiable->getKey(),
                    'hash' => sha1($notifiable->getEmailForVerification()),
                ]
            );
        });
    }
}
