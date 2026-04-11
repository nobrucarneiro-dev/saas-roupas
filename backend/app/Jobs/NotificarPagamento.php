<?php

namespace App\Jobs;

use App\Models\Order;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

class NotificarPagamento implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public function __construct(
        public string $orderId
    ) {
    }

    public function handle(): void
    {
        $order = Order::find($this->orderId);

        if (!$order) {
            Log::warning('NotificarPagamento: pedido não encontrado', [
                'order_id' => $this->orderId,
            ]);
            return;
        }

        Log::info('✅ Pagamento confirmado', [
            'order_id' => $order->id,
            'customer_name' => $order->customer_name,
            'total' => $order->total,
            'status' => $order->status,
        ]);

        // Aqui você pode adicionar lógica para:
        // - Enviar e-mail de confirmação
        // - Enviar notificação por SMS/WhatsApp
        // - Atualizar estoque
        // - Registrar evento de analytics
        // etc.
    }
}
