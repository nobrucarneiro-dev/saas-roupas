<?php

namespace Database\Factories;

use App\Models\Tenant;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Tenant>
 */
class TenantFactory extends Factory
{
    protected $model = Tenant::class;

    public function definition(): array
    {
        $store = fake()->unique()->company();

        return [
            'name' => $store,
            'slug' => Str::slug($store),
            'whatsapp' => '55' . fake()->numerify('11#########'),
            'instagram' => '@' . Str::slug($store, ''),
            'active' => true,
        ];
    }
}
