<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

class ProductVariant extends Model
{
    use HasUuids;

    protected $keyType = 'string';
    public $incrementing = false;

    protected $fillable = [
        'tenant_id',
        'product_id',
        'size',
        'color',
        'variant_key',
        'stock',
        'active',
    ];

    protected function casts(): array
    {
        return [
            'stock' => 'integer',
            'active' => 'boolean',
        ];
    }

    public function product(): \Illuminate\Database\Eloquent\Relations\BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public static function makeKey(?string $size, ?string $color): string
    {
        return mb_strtolower(trim($size ?? '')).'|'.mb_strtolower(trim($color ?? ''));
    }
}
