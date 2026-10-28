<?php

namespace App\Jobs;

use App\Models\FunnelEvent;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

class RegisterFunnelEvent implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public function __construct(
        private readonly string $eventId,
        private readonly string $tenantId,
        private readonly string $event,
        private readonly ?string $productId,
        private readonly ?string $source,
        private readonly ?string $visitorId,
    ) {
        $this->onQueue('default');
    }

    public function handle(): void
    {
        FunnelEvent::firstOrCreate(
            ['id' => $this->eventId],
            [
                'tenant_id' => $this->tenantId,
                'product_id' => $this->productId,
                'event' => $this->event,
                'source' => $this->source,
                'visitor_id' => $this->visitorId,
            ]
        );
    }
}
