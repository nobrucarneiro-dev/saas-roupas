<?php

namespace App\Models;

use App\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Product extends Model
{
    use BelongsToTenant, HasFactory, HasUuids, SoftDeletes;

    protected $keyType = 'string';
    public $incrementing = false;

    protected $fillable = [
        'tenant_id',
        'name',
        'slug',
        'price',
        'description',
        'images',
        'sizes',
        'inventory_type',
        'sku',
        'barcode',
        'category',
        'attributes',
        'made_to_order',
        'production_days',
        'stock',
        'active',
    ];

    protected function casts(): array
    {
        return [
            'images'  => 'array',
            'sizes'   => 'array',
            'attributes' => 'array',
            'price'   => 'decimal:2',
            'stock'   => 'integer',
            'active'  => 'boolean',
            'made_to_order' => 'boolean',
            'production_days' => 'integer',
        ];
    }

    public function scopeActive(\Illuminate\Database\Eloquent\Builder $query): \Illuminate\Database\Eloquent\Builder
    {
        return $query->where('active', true);
    }

    public function orderItems(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function variants(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(ProductVariant::class)->orderBy('size')->orderBy('color');
    }

    public function events(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(ProductEvent::class);
    }
}
