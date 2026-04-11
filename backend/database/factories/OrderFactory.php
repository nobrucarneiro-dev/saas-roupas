<?php

namespace Database\Factories;

use App\Models\Order;
use App\Models\Tenant;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Order>
 */
class OrderFactory extends Factory
{
    protected $model = Order::class;

    public function definition(): array
    {
        return [
            'tenant_id' => Tenant::factory(),
            'customer_name' => fake()->name(),
            'customer_phone' => '55' . fake()->numerify('11#########'),
            'status' => fake()->randomElement(['new', 'paid', 'shipped', 'delivered']),
            'total' => number_format(fake()->numberBetween(2990, 99990) / 100, 2, '.', ''),
        ];
    }
}
