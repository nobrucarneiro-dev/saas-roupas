<?php

namespace App\Jobs;

use App\Models\Product;
use App\Models\ProductEvent;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

class ProcessarEvento implements ShouldQueue
{
    use Queueable;

    public $tries = 3;

    private const ALLOWED_ACTIONS = [
        'view',
        'whatsapp_click',
        'checkout_start',
        'purchase',
    ];

    public function __construct(
        private readonly string $tenant_id,
        private readonly string $product_id,
        private readonly string $action,
    ) {
        $this->onConnection('redis');
    }

    public function handle(): void
    {
        if (! in_array($this->action, self::ALLOWED_ACTIONS, true)) {
            return;
        }

        $isProductFromTenant = Product::query()
            ->whereKey($this->product_id)
            ->where('tenant_id', $this->tenant_id)
            ->exists();

        if (! $isProductFromTenant) {
            return;
        }

        ProductEvent::create([
            'tenant_id' => $this->tenant_id,
            'product_id' => $this->product_id,
            'action' => $this->action,
        ]);
    }
}
