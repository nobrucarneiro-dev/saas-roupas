<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Tenant extends Model
{
    use HasFactory, HasUuids;

    protected $keyType = 'string';
    public $incrementing = false;
    public $timestamps = true;

    protected $fillable = [
        'name',
        'slug',
        'whatsapp',
        'instagram',
        'logo',
        'active',
        'plan',
        'business_segment',
        
        // Configurações de frete
        'shipping_origin_cep',
        'shipping_default_weight',
        'shipping_default_height',
        'shipping_default_width',
        'shipping_default_length',
        'shipping_pickup_enabled',
        'shipping_pickup_address',
        'shipping_local_enabled',
        'shipping_local_fee',
        'shipping_arrange_enabled',
        'shipping_national_enabled',
    ];

    protected function casts(): array
    {
        return [
            'active'                    => 'boolean',
            'shipping_default_weight'   => 'decimal:2',
            'shipping_pickup_enabled'   => 'boolean',
            'shipping_local_enabled'    => 'boolean',
            'shipping_local_fee'        => 'decimal:2',
            'shipping_arrange_enabled'  => 'boolean',
            'shipping_national_enabled' => 'boolean',
            'created_at'                => 'datetime',
        ];
    }

    public function reviews(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(Review::class);
    }

    public function isPlanPlus(): bool
    {
        return $this->plan === 'plus';
    }

    public function isPlanBasic(): bool
    {
        return $this->plan === 'basic';
    }

    public function users(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(User::class);
    }

    public function owner(): \Illuminate\Database\Eloquent\Relations\HasOne
    {
        return $this->hasOne(User::class)->where('role', 'tenant_owner');
    }

    public function products(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(Product::class);
    }

    public function orders(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(Order::class);
    }

    public function subscription(): \Illuminate\Database\Eloquent\Relations\HasOne
    {
        return $this->hasOne(Subscription::class)
                    ->orderByDesc('created_at')
                    ->limit(1);
    }

    public function subscriptions(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(Subscription::class);
    }

    public function invitations(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(Invitation::class);
    }

    public function activeSubscription(): \Illuminate\Database\Eloquent\Relations\HasOne
    {
        return $this->hasOne(Subscription::class)
            ->whereIn('status', ['active', 'trial'])
            ->orderBy('created_at', 'desc');
    }

    public function isActive(): bool
    {
        return $this->active === true;
    }
}
