<?php

namespace App\Jobs;

use App\Models\Order;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class NotificarPagamento implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public function __construct(
        public string $orderId
    ) {}

    public function handle(): void
    {
        $order = Order::with(['items', 'tenant'])->find($this->orderId);

        if (!$order) {
            Log::warning('NotificarPagamento: pedido não encontrado', [
                'order_id' => $this->orderId,
            ]);
            return;
        }

        $tenant = $order->tenant;
        
        if (!$tenant || !$tenant->whatsapp) {
            Log::warning('NotificarPagamento: tenant sem WhatsApp', [
                'order_id' => $this->orderId,
                'tenant_id' => $order->tenant_id,
            ]);
            return;
        }

        // Formatar mensagem
        $total = number_format((float) $order->total, 2, ',', '.');
        $itemsText = $order->items->map(function ($item) {
            return "- {$item->product_name} (x{$item->quantity})";
        })->join("\n");

        $mensagem = "🎉 *Novo Pagamento Aprovado!*\n\n" .
                   "📦 Pedido: #{$order->id}\n" .
                   "👤 Cliente: {$order->customer_name}\n" .
                   "📞 Telefone: {$order->customer_phone}\n\n" .
                   "*Itens:*\n{$itemsText}\n\n" .
                   "💰 Total: R$ {$total}\n\n" .
                   "Acesse o painel para gerenciar o pedido.";

        // Enviar via WhatsApp (simulado - integração real seria via API oficial)
        Log::info('NotificarPagamento: mensagem gerada', [
            'order_id' => $this->orderId,
            'tenant_whatsapp' => $tenant->whatsapp,
            'message' => $mensagem,
        ]);

        // TODO: Integrar com API oficial do WhatsApp Business
        // ou serviço como Twilio, MessageBird, etc.
        // Por enquanto, apenas logamos a mensagem
    }

    public function failed(\Throwable $exception): void
    {
        Log::error('NotificarPagamento: job falhou', [
            'order_id' => $this->orderId,
            'error' => $exception->getMessage(),
        ]);
    }
}
