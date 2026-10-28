<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProductResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'          => $this->id,
            'tenant_id'   => $this->tenant_id,
            'name'        => $this->name,
            'slug'        => $this->slug,
            'price'       => (float) $this->price,
            'description' => $this->description,
            'images'      => $this->images ?? [],
            'sizes'       => $this->sizes ?? [],
            'inventory_type' => $this->inventory_type ?? 'simple',
            'sku'          => $this->sku,
            'barcode'      => $this->barcode,
            'category'     => $this->category,
            'attributes'   => $this->attributes ?? [],
            'made_to_order' => (bool) $this->made_to_order,
            'production_days' => $this->production_days,
            'variants'    => $this->whenLoaded('variants', fn () => $this->variants->map(fn ($variant) => [
                'id' => $variant->id,
                'size' => $variant->size,
                'color' => $variant->color,
                'stock' => $variant->stock,
                'active' => $variant->active,
            ])->values()),
            'stock'       => $this->stock,
            'active'      => $this->active,
            'created_at'  => $this->created_at?->toIso8601String(),
            'updated_at'  => $this->updated_at?->toIso8601String(),
        ];
    }
}
