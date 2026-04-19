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
        $paymentData = $paymentProvider->getPayment($this->paymentId);
        $mpStatus    = $paymentData['status'] ?? null;
        $externalRef = $paymentData['external_reference'] ?? null;

        Log::info('[payments] Processando pagamento', [
            'payment_id' => $this->paymentId,
            'status'     => $mpStatus,
        ]);

        if (! $externalRef) {
            Log::warning('[payments] external_reference ausente — ignorando', [
                'payment_id' => $this->paymentId,
            ]);
            return;
        }

        $order = Order::find($externalRef);

        if (! $order) {
            Log::warning('[payments] Pedido não encontrado', [
                'payment_id'  => $this->paymentId,
                'external_ref' => $externalRef,
            ]);
            return;
        }

        $newOrderStatus = match ($mpStatus) {
            'approved' => 'paid',
            'rejected' => 'cancelled',
            default    => null,
        };

        // Idempotência: não processar novamente se o pedido já está no status final
        if ($newOrderStatus !== null && $order->status === $newOrderStatus) {
            Log::info('[payments] Pedido já está no status alvo — ignorando', [
                'payment_id' => $this->paymentId,
                'order_id'   => $order->id,
                'status'     => $order->status,
            ]);
            return;
        }

        if ($newOrderStatus !== null) {
            $order->update(['status' => $newOrderStatus]);
        }

        // Atualizar o registro de Payment com os dados vindos do Mercado Pago
        $payment = $order->payments()->first();
        if ($payment) {
            $paymentUpdate = [
                'mp_payment_id'  => (string) $this->paymentId,
                'status_detail'  => $paymentData['status_detail'] ?? null,
                'payment_method' => $paymentData['payment_method_id'] ?? null,
                'payment_type'   => $paymentData['payment_type_id'] ?? null,
                'status'         => match ($mpStatus) {
                    'approved'   => 'approved',
                    'rejected'   => 'rejected',
                    'cancelled'  => 'cancelled',
                    'in_process' => 'in_process',
                    default      => 'pending',
                },
            ];

            if ($mpStatus === 'approved') {
                $paymentUpdate['approved_at'] = now();
            }

            $payment->update($paymentUpdate);
        }

        Log::info('[payments] Pedido atualizado', [
            'payment_id'   => $this->paymentId,
            'order_id'     => $order->id,
            'order_status' => $newOrderStatus ?? $order->status,
        ]);

        if ($mpStatus === 'approved') {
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
