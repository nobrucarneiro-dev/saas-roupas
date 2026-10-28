<?php

namespace App\Http\Controllers;

use App\Jobs\NotificarPagamento;
use App\Jobs\ProcessMercadoPagoSubscriptionJob;
use App\Jobs\ProcessMercadoPagoWebhookJob;
use App\Models\Order;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class WebhookController extends Controller
{
    public function mercadopago(Request $request)
    {
        // Verificar assinatura do Mercado Pago
        $signature = $request->header('x-signature');
        $webhookSecret = config('services.mercadopago.webhook_secret');

        if (!$this->verificarAssinatura($request, $signature, $webhookSecret)) {
            Log::warning('Webhook MP: assinatura inválida', [
                'signature' => $signature,
                'ip' => $request->ip(),
            ]);
            // Retornar 200 para MP não retentar
            return response()->json(['status' => 'ok'], 200);
        }

        $payload = $request->all();

        Log::info('Webhook MP recebido', [
            'type' => $payload['type'] ?? null,
            'action' => $payload['action'] ?? null,
            'data_id' => $payload['data']['id'] ?? null,
        ]);

        // Processar apenas eventos de pagamento aprovado
        if (($payload['type'] ?? null) === 'payment' && ($payload['action'] ?? null) === 'payment.updated') {
            $paymentId = $payload['data']['id'] ?? null;

            if ($paymentId) {
                try {
                    dispatch(new ProcessMercadoPagoWebhookJob($paymentId));
                } catch (\Throwable $e) {
                    Log::error('Webhook MP: falha ao enfileirar job — processando de forma síncrona', [
                        'payment_id' => $paymentId,
                        'error'      => $e->getMessage(),
                    ]);
                    $this->processarPagamento($paymentId);
                }
            }
        }

        // Sempre retornar 200 para MP não retentar
        return response()->json(['status' => 'ok'], 200);
    }

    private function verificarAssinatura(Request $request, ?string $signature, ?string $secret): bool
    {
        if (!$signature || !$secret) {
            return false;
        }

        // MP envia x-signature no formato: "ts=timestamp,v1=hash"
        $parts = [];
        foreach (explode(',', $signature) as $part) {
            [$key, $value] = explode('=', $part, 2);
            $parts[$key] = $value;
        }

        $timestamp = $parts['ts'] ?? null;
        $hash = $parts['v1'] ?? null;

        if (!$timestamp || !$hash) {
            return false;
        }

        // Construir o payload para validação
        $xRequestId = $request->header('x-request-id', '');
        $dataId = $request->input('data.id', '');
        $manifest = "id:{$dataId};request-id:{$xRequestId};ts:{$timestamp};";

        // Calcular HMAC
        $calculatedHash = hash_hmac('sha256', $manifest, $secret);

        return hash_equals($calculatedHash, $hash);
    }

    private function processarPagamento(string $paymentId): void
    {
        try {
            // Buscar informações do pagamento no Mercado Pago
            $mpService = app(\App\Services\MercadoPagoService::class);
            $payment = $mpService->getPayment($paymentId);

            if ($payment['status'] !== 'approved') {
                Log::info('Webhook MP: pagamento não aprovado', [
                    'payment_id' => $paymentId,
                    'status' => $payment['status'],
                ]);
                return;
            }

            // Buscar pedido pelo external_reference
            $externalReference = $payment['external_reference'] ?? null;

            if (!$externalReference) {
                Log::warning('Webhook MP: external_reference não encontrado', [
                    'payment_id' => $paymentId,
                ]);
                return;
            }

            $order = Order::where('id', $externalReference)->first();

            if (!$order) {
                Log::warning('Webhook MP: pedido não encontrado', [
                    'payment_id' => $paymentId,
                    'external_reference' => $externalReference,
                ]);
                return;
            }

            // Atualizar status do pedido
            $order->status = 'paid';
            $order->save();

            Log::info('Webhook MP: pagamento processado', [
                'payment_id' => $paymentId,
                'order_id' => $order->id,
            ]);

            // Disparar job de notificação
            dispatch(new NotificarPagamento($order->id));
        } catch (\Exception $e) {
            Log::error('Webhook MP: erro ao processar pagamento', [
                'payment_id' => $paymentId,
                'error' => $e->getMessage(),
            ]);
        }
    }

    /**
     * Webhook para assinaturas (preapprovals) do Mercado Pago
     */
    public function subscription(Request $request)
    {
        $signature = $request->header('x-signature');
        $webhookSecret = config('services.mercadopago.webhook_secret');

        if (! $this->verificarAssinatura($request, $signature, $webhookSecret)) {
            Log::warning('Webhook MP Subscription: assinatura inválida', [
                'ip' => $request->ip(),
            ]);

            return response()->json(['status' => 'ok'], 200);
        }

        $payload = $request->all();

        Log::info('Webhook MP Subscription recebido', [
            'type' => $payload['type'] ?? null,
            'action' => $payload['action'] ?? null,
            'data_id' => $payload['data']['id'] ?? null,
        ]);

        // Processar apenas eventos de preapproval
        if (($payload['type'] ?? null) === 'subscription_preapproval') {
            $preapprovalId = $payload['data']['id'] ?? null;

            if ($preapprovalId) {
                try {
                    dispatch(new ProcessMercadoPagoSubscriptionJob($preapprovalId));
                } catch (\Throwable $e) {
                    Log::error('Webhook MP Subscription: falha ao enfileirar job — processando de forma síncrona', [
                        'preapproval_id' => $preapprovalId,
                        'error'          => $e->getMessage(),
                    ]);
                    $this->processarAssinatura($preapprovalId);
                }
            }
        }

        return response()->json(['status' => 'ok'], 200);
    }

    private function processarAssinatura(string $preapprovalId): void
    {
        try {
            // Buscar assinatura no banco
            $subscription = \App\Models\Subscription::where('mp_subscription_id', $preapprovalId)
                ->orWhere('mp_preapproval_id', $preapprovalId)
                ->first();

            if (!$subscription) {
                Log::warning('Webhook MP Subscription: assinatura não encontrada', [
                    'preapproval_id' => $preapprovalId,
                ]);
                return;
            }

            // Buscar status atual no Mercado Pago
            $client = new \MercadoPago\Client\PreApproval\PreApprovalClient();
            $preapproval = $client->get($preapprovalId);

            Log::info('Webhook MP Subscription: status', [
                'preapproval_id' => $preapprovalId,
                'status' => $preapproval->status,
                'subscription_id' => $subscription->id,
            ]);

            // Atualizar status da assinatura baseado no MP
            switch ($preapproval->status) {
                case 'authorized':
                case 'active':
                    $subscription->status = 'active';
                    $subscription->expires_at = now()->addMonth();
                    break;
                
                case 'paused':
                    $subscription->status = 'inactive';
                    break;
                
                case 'cancelled':
                    $subscription->status = 'inactive';
                    break;
            }

            $subscription->save();

            Log::info('Webhook MP Subscription: assinatura atualizada', [
                'subscription_id' => $subscription->id,
                'new_status' => $subscription->status,
            ]);

        } catch (\Exception $e) {
            Log::error('Webhook MP Subscription: erro ao processar', [
                'preapproval_id' => $preapprovalId,
                'error' => $e->getMessage(),
            ]);
        }
    }
}
