<?php

namespace Database\Factories;

use App\Models\Product;
use App\Models\Tenant;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Product>
 */
class ProductFactory extends Factory
{
    protected $model = Product::class;

    public function definition(): array
    {
        $name = fake()->unique()->words(3, true);

        return [
            'tenant_id' => Tenant::factory(),
            'name' => Str::title($name),
            'slug' => Str::slug($name) . '-' . fake()->unique()->numberBetween(100, 999),
            'price' => number_format(fake()->numberBetween(2990, 29990) / 100, 2, '.', ''),
            'description' => fake()->sentence(),
            'images' => [],
            'sizes' => collect(['P', 'M', 'G', 'GG'])->random(fake()->numberBetween(1, 4))->values()->all(),
            'stock' => fake()->numberBetween(0, 100),
            'active' => fake()->boolean(70),
        ];
    }
}
