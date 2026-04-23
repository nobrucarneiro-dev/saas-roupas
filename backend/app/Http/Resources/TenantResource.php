<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TenantResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $publicUrl = config('app.public_url', config('app.url'));
        
        return [
            'id'                  => $this->id,
            'name'                => $this->name,
            'slug'                => $this->slug,
            'public_link'         => "{$publicUrl}/{$this->slug}",
            'whatsapp'            => $this->whatsapp,
            'instagram'           => $this->instagram,
            'logo'                => $this->logo,
            'active'              => $this->active,
            'shipping_origin_cep' => $this->shipping_origin_cep,
            'created_at'          => $this->created_at?->toIso8601String(),
            'active_subscription' => SubscriptionResource::make($this->whenLoaded('activeSubscription')),
            'owner'               => UserResource::make($this->whenLoaded('owner')),
        ];
    }
}
