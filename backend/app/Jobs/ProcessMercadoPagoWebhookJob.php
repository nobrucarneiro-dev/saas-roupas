<?php

namespace App\Jobs;

use App\Contracts\PaymentProvider;
use App\Models\Order;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;

class ProcessMercadoPagoWebhookJob implements ShouldQueue
{
    use Queueable;

    public string $queue = 'payments';
    public int $tries = 5;

    public function __construct(public readonly string $paymentId) {}

    public function backoff(): array
    {
        return [10, 30, 60, 120, 300];
    }

    public function handle(PaymentProvider $paymentProvider): void
    {
        $payment = $paymentProvider->getPayment($this->paymentId);
        $status = $payment['status'] ?? null;
        $externalReference = $payment['external_reference'] ?? null;

        Log::info('[payments] Processando pagamento', [
            'payment_id' => $this->paymentId,
            'status'     => $status,
        ]);

        if (!$externalReference) {
            Log::warning('[payments] external_reference ausente — ignorando', [
                'payment_id' => $this->paymentId,
            ]);
            return;
        }

        $order = Order::find($externalReference);

        if (!$order) {
            Log::warning('[payments] Pedido não encontrado', [
                'payment_id'         => $this->paymentId,
                'external_reference' => $externalReference,
            ]);
            return;
        }

        $newStatus = match ($status) {
            'approved' => 'paid',
            'rejected' => 'cancelled',
            'pending'  => 'pending',
            default    => null,
        };

        if ($newStatus === null) {
            Log::info('[payments] Status desconhecido — ignorando', [
                'payment_id' => $this->paymentId,
                'status'     => $status,
            ]);
            return;
        }

        $order->update(['status' => $newStatus]);

        Log::info('[payments] Pedido atualizado', [
            'payment_id' => $this->paymentId,
            'order_id'   => $order->id,
            'status'     => $newStatus,
        ]);

        if ($status === 'approved') {
            dispatch(new NotificarPagamento($order->id));
        }
    }

    public function failed(\Throwable $e): void
    {
        Log::error('[payments] Job falhou após todas as tentativas', [
            'payment_id' => $this->paymentId,
            'error'      => $e->getMessage(),
        ]);
    }
}
