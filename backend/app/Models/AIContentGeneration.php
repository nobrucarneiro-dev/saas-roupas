<?php

namespace App\Models;

use App\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AIContentGeneration extends Model
{
    use HasUuids, BelongsToTenant;

    protected $table = 'ai_content_generations';

    public $timestamps = false;

    protected $fillable = [
        'tenant_id',
        'product_id',
        'tipo',
        'tom',
        'resultado',
        'created_at',
    ];

    protected $casts = [
        'resultado' => 'array',
        'created_at' => 'datetime',
    ];

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}
