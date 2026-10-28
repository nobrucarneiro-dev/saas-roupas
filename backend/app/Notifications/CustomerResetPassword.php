<?php

namespace App\Notifications;

use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Support\Facades\Log;

class CustomerResetPassword extends ResetPassword implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public array $backoff = [60, 300, 900];

    public function __construct(string $token, private readonly string $storeSlug)
    {
        parent::__construct($token);
        $this->onQueue('emails');
    }

    protected function resetUrl($notifiable): string
    {
        $frontendUrl = rtrim((string) config('app.frontend_url'), '/');

        return sprintf(
            '%s/%s/resetar-senha?token=%s&email=%s',
            $frontendUrl,
            rawurlencode($this->storeSlug),
            rawurlencode($this->token),
            rawurlencode($notifiable->getEmailForPasswordReset()),
        );
    }

    public function failed(\Throwable $exception): void
    {
        Log::error('[Mail] Falha definitiva ao enviar recuperação de senha de cliente', [
            'error' => $exception->getMessage(),
        ]);
    }
}
