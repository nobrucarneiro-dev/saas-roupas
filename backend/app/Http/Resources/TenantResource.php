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
            'whatsapp'            => $this->whatsapp ?? '',
            'instagram'           => $this->instagram ?? '',
            'logo'                => $this->logo,
            'active'              => $this->active,
            'business_segment'    => $this->business_segment ?? 'fashion',
            'shipping_origin_cep' => $this->shipping_origin_cep ?? '',
            'shipping_pickup_enabled' => (bool) $this->shipping_pickup_enabled,
            'shipping_pickup_address' => $this->shipping_pickup_address ?? '',
            'shipping_local_enabled' => (bool) $this->shipping_local_enabled,
            'shipping_local_fee' => (float) ($this->shipping_local_fee ?? 0),
            'shipping_arrange_enabled' => (bool) $this->shipping_arrange_enabled,
            'shipping_national_enabled' => (bool) ($this->shipping_national_enabled ?? true),
            'created_at'          => $this->created_at?->toIso8601String(),
            'active_subscription' => SubscriptionResource::make($this->whenLoaded('activeSubscription')),
            'owner'               => UserResource::make($this->whenLoaded('owner')),
        ];
    }
}
