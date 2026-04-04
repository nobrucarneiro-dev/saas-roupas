<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OrderItemResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'         => $this->id,
            'product_id' => $this->product_id,
            'price'      => (float) $this->price,
            'quantity'   => $this->quantity,
            'subtotal'   => (float) ($this->price * $this->quantity),
            'product'    => ProductResource::make($this->whenLoaded('product')),
        ];
    }
}
