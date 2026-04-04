<?php

namespace App\Jobs;

use App\Models\ProductEvent;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

class RegistrarEventoJob implements ShouldQueue
{
    use Queueable;

    public function __construct(
        private readonly string $tenantId,
        private readonly string $productId,
        private readonly string $action,
    ) {}

    public function handle(): void
    {
        ProductEvent::create([
            'tenant_id'  => $this->tenantId,
            'product_id' => $this->productId,
            'action'     => $this->action,
        ]);
    }
}
