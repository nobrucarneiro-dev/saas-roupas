<?php

namespace Database\Seeders;

use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DevelopmentTenantSeeder extends Seeder
{
    public function run(): void
    {
        $this->seedTenant(
            slug: 'lojadopai',
            name: 'Loja do Pai',
            whatsapp: '5511999999999',
            instagram: '@lojadopai',
            ownerEmail: 'dono@lojadopai.com',
            memberEmail: 'funcionario@lojadopai.com'
        );

        $this->seedTenant(
            slug: 'minhaloja',
            name: 'Minha Loja',
            whatsapp: '5511888888888',
            instagram: null,
            ownerEmail: 'dono@minhaloja.com',
            memberEmail: 'funcionario@minhaloja.com'
        );
    }

    private function seedTenant(
        string $slug,
        string $name,
        string $whatsapp,
        ?string $instagram,
        string $ownerEmail,
        string $memberEmail
    ): void {
        $tenant = Tenant::updateOrCreate(
            ['slug' => $slug],
            [
                'name' => $name,
                'whatsapp' => $whatsapp,
                'instagram' => $instagram,
                'active' => true,
            ]
        );

        Subscription::updateOrCreate(
            ['tenant_id' => $tenant->id],
            [
                'plan' => 'basic',
                'status' => 'active',
                'expires_at' => now()->addYear(),
            ]
        );

        User::updateOrCreate(
            ['email' => $ownerEmail],
            [
                'tenant_id' => $tenant->id,
                'name' => 'Dono(a) ' . $name,
                'password' => Hash::make('password'),
                'role' => 'tenant_owner',
                'active' => true,
                'email_verified_at' => now(),
            ]
        );

        User::updateOrCreate(
            ['email' => $memberEmail],
            [
                'tenant_id' => $tenant->id,
                'name' => 'Funcionario(a) ' . $name,
                'password' => Hash::make('password'),
                'role' => 'tenant_member',
                'active' => true,
                'email_verified_at' => now(),
            ]
        );

        $this->seedProductsAndOrders($tenant);
    }

    private function seedProductsAndOrders(Tenant $tenant): void
    {
        OrderItem::query()->whereIn(
            'order_id',
            Order::query()->where('tenant_id', $tenant->id)->pluck('id')
        )->delete();

        Order::query()->where('tenant_id', $tenant->id)->delete();
        Product::withTrashed()->where('tenant_id', $tenant->id)->forceDelete();

        $products = collect();

        for ($index = 1; $index <= 10; $index++) {
            $productName = fake()->unique()->words(3, true);

            $products->push(Product::create([
                'tenant_id' => $tenant->id,
                'name' => Str::title($productName),
                'slug' => Str::slug($productName) . '-' . $index,
                'price' => number_format(fake()->numberBetween(2990, 29990) / 100, 2, '.', ''),
                'description' => fake()->sentence(),
                'images' => [],
                'sizes' => ['P', 'M', 'G'],
                'stock' => fake()->numberBetween(1, 50),
                'active' => $index <= 5,
            ]));
        }

        $statuses = ['new', 'paid', 'shipped', 'delivered', 'paid'];

        for ($orderIndex = 0; $orderIndex < 5; $orderIndex++) {
            $order = Order::create([
                'tenant_id' => $tenant->id,
                'customer_name' => fake()->name(),
                'customer_phone' => '55' . fake()->numerify('11#########'),
                'status' => $statuses[$orderIndex],
                'total' => 0,
            ]);

            $items = $products->random(fake()->numberBetween(1, 3));
            $items = $items instanceof Product ? collect([$items]) : $items;

            $total = 0;

            foreach ($items as $product) {
                $quantity = fake()->numberBetween(1, 3);
                $lineTotal = (float) $product->price * $quantity;
                $total += $lineTotal;

                OrderItem::create([
                    'order_id' => $order->id,
                    'product_id' => $product->id,
                    'product_name' => $product->name,
                    'price' => $product->price,
                    'quantity' => $quantity,
                ]);
            }

            $order->update([
                'total' => number_format($total, 2, '.', ''),
            ]);
        }
    }
}
