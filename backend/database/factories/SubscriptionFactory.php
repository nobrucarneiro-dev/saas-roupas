<?php

namespace Database\Factories;

use App\Models\Subscription;
use App\Models\Tenant;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Subscription>
 */
class SubscriptionFactory extends Factory
{
    protected $model = Subscription::class;

    public function definition(): array
    {
        return [
            'tenant_id' => Tenant::factory(),
            'plan' => fake()->randomElement(['basic', 'plus']),
            'status' => fake()->randomElement(['active', 'inactive', 'trial']),
            'expires_at' => now()->addMonths(fake()->numberBetween(1, 12)),
        ];
    }
}
