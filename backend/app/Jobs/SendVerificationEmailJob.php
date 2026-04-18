<?php

namespace App\Jobs;

use App\Models\User;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;

class SendVerificationEmailJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public function __construct(public readonly User $user) 
    {
        $this->onQueue('emails'); 
    }

    public function backoff(): array
    {
        return [10, 60, 300];
    }

    public function handle(): void
    {
        // Use the base (non-queued) VerifyEmail notification — this job IS the queue layer.
        // Bypasses User::sendEmailVerificationNotification() which would re-enqueue VerifyEmailQueued.
        $this->user->notify(new VerifyEmail());

        Log::info('[emails] E-mail de verificação enviado', [
            'user_id' => $this->user->id,
            'email'   => $this->user->email,
        ]);
    }

    public function failed(\Throwable $e): void
    {
        Log::error('[emails] Falha definitiva ao enviar e-mail de verificação', [
            'user_id' => $this->user->id,
            'error'   => $e->getMessage(),
        ]);
    }
}
