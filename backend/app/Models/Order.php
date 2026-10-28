<?php

namespace App\Models;

use App\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Order extends Model
{
    use BelongsToTenant, HasFactory, HasUuids;

    protected $keyType = 'string';
    public $incrementing = false;
    public $timestamps = true;

    protected $fillable = [
        'tenant_id',
        'customer_id',
        'customer_name',
        'customer_phone',
        'status',
        'total',
        
        // Dados de frete
        'shipping_method',
        'shipping_service',
        'shipping_cost',
        'shipping_delivery_days',
        'shipping_company',
        
        // Endereço de entrega
        'shipping_cep',
        'shipping_rua',
        'shipping_numero',
        'shipping_complemento',
        'shipping_bairro',
        'shipping_cidade',
        'shipping_estado',
        'inventory_released_at',
        'source',
        'sales_channel',
        'payment_method',
        'discount',
        'paid_at',
    ];

    protected function casts(): array
    {
        return [
            'total'          => 'decimal:2',
            'shipping_cost'  => 'decimal:2',
            'created_at'     => 'datetime',
            'inventory_released_at' => 'datetime',
            'discount'       => 'decimal:2',
            'paid_at'        => 'datetime',
        ];
    }

    public function items(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function customer(): \Illuminate\Database\Eloquent\Relations\BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function payments(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(Payment::class);
    }

    public function statusHistory(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(OrderStatusHistory::class)->orderBy('created_at');
    }
}
