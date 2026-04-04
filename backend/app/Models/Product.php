<?php

namespace App\Models;

use App\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Product extends Model
{
    use BelongsToTenant, HasFactory, HasUuids;

    protected $fillable = [
        'tenant_id',
        'name',
        'slug',
        'price',
        'description',
        'images',
        'sizes',
        'stock',
        'active',
    ];

    protected function casts(): array
    {
        return [
            'images'  => 'array',
            'sizes'   => 'array',
            'price'   => 'decimal:2',
            'stock'   => 'integer',
            'active'  => 'boolean',
        ];
    }

    public function orderItems(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function events(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(ProductEvent::class);
    }
}
