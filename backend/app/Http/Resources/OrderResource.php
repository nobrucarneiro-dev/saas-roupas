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
            'created_at'     => $this->created_at?->toIso8601String(),
            'items'          => OrderItemResource::collection($this->whenLoaded('items')),
        ];
    }
}
