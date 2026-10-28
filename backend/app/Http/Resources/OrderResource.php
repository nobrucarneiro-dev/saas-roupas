<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'             => $this->id,
            'tenant_id'      => $this->tenant_id,
            'customer_name'  => $this->customer_name,
            'customer_phone' => $this->customer_phone,
            'status'         => $this->status,
            'total'          => (float) $this->total,
            'source'         => $this->source,
            'sales_channel'  => $this->sales_channel ?? 'online',
            'payment_method' => $this->payment_method,
            'discount'       => (float) ($this->discount ?? 0),
            'paid_at'        => $this->paid_at?->toIso8601String(),
            'created_at'     => $this->created_at?->toIso8601String(),
            'items'          => OrderItemResource::collection($this->whenLoaded('items')),
            'status_history' => $this->whenLoaded('statusHistory', fn () => $this->statusHistory->map(fn ($entry) => [
                'id' => $entry->id,
                'from_status' => $entry->from_status,
                'to_status' => $entry->to_status,
                'created_at' => $entry->created_at?->toIso8601String(),
                'responsible' => $entry->user?->name ?? 'Sistema',
            ])),
        ];
    }
}
