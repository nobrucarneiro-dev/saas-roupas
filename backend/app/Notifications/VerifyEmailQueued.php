<?php

namespace App\Notifications;

use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Support\Facades\Log;

class VerifyEmailQueued extends VerifyEmail implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public array $backoff = [60, 300, 900];

    public function __construct()
    {
        $this->onQueue('emails');
    }

    public function failed(\Throwable $exception): void
    {
        Log::error('[Mail] Falha definitiva ao enviar e-mail de verificação', [
            'error' => $exception->getMessage(),
            'class' => static::class,
        ]);
    }
}
