<?php

namespace App\Jobs;

use App\Models\Subscription;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;
use MercadoPago\Client\PreApproval\PreApprovalClient;

class ProcessMercadoPagoSubscriptionJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 5;

    public function __construct(public readonly string $preapprovalId)
    {
        $this->onQueue('payments');
    }

    public function backoff(): array
    {
        return [10, 30, 60, 120, 300];
    }

    public function handle(): void
    {
        $subscription = Subscription::where('mp_subscription_id', $this->preapprovalId)
            ->orWhere('mp_preapproval_id', $this->preapprovalId)
            ->first();

        if (!$subscription) {
            Log::warning('[payments] Assinatura não encontrada', [
                'preapproval_id' => $this->preapprovalId,
            ]);
            return;
        }

        $client = new PreApprovalClient();
        $preapproval = $client->get($this->preapprovalId);

        Log::info('[payments] Processando assinatura', [
            'preapproval_id'  => $this->preapprovalId,
            'status'          => $preapproval->status,
            'subscription_id' => $subscription->id,
        ]);

        match ($preapproval->status) {
            'authorized', 'active' => $subscription->update([
                'status'     => 'active',
                'expires_at' => now()->addMonth(),
            ]),
            'paused', 'cancelled' => $subscription->update(['status' => 'inactive']),
            default => null,
        };

        Log::info('[payments] Assinatura atualizada', [
            'subscription_id' => $subscription->id,
            'new_status'      => $subscription->fresh()->status,
        ]);
    }

    public function failed(\Throwable $e): void
    {
        Log::error('[payments] Job de assinatura falhou após todas as tentativas', [
            'preapproval_id' => $this->preapprovalId,
            'error'          => $e->getMessage(),
        ]);
    }
}
