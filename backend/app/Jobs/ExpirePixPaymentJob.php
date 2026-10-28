<?php

namespace App\Jobs;

use App\Contracts\PaymentProvider;
use App\Models\Payment;
use App\Services\InventoryService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class ExpirePixPaymentJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public function __construct(public readonly string $paymentId)
    {
        $this->onQueue('payments');
    }

    public function handle(PaymentProvider $provider, InventoryService $inventory): void
    {
        $payment = Payment::with('order')->find($this->paymentId);
        if (! $payment || ! $payment->isPending() || ! $payment->expires_at || $payment->expires_at->isFuture()) {
            return;
        }

        if ($payment->mp_payment_id) {
            try {
                $remote = $provider->getPayment($payment->mp_payment_id);
                if (($remote['status'] ?? null) === 'approved') {
                    DB::transaction(function () use ($payment) {
                        $payment->update(['status' => 'approved', 'approved_at' => now()]);
                        $payment->order?->update(['status' => 'paid', 'paid_at' => now()]);
                    });
                    return;
                }
            } catch (\Throwable $error) {
                Log::warning('[payments] Não foi possível confirmar Pix expirado', [
                    'payment_id' => $payment->id,
                    'error' => $error->getMessage(),
                ]);
                throw $error;
            }
        }

        DB::transaction(function () use ($payment, $inventory) {
            $payment->update(['status' => 'cancelled', 'status_detail' => 'expired']);
            $payment->order?->update(['status' => 'cancelled']);
            if ($payment->order) {
                $inventory->release($payment->order);
            }
        });
    }
}
