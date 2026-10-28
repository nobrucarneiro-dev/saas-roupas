<?php

namespace Database\Seeders;

use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\Customer;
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
        if (! app()->environment(['local', 'testing'])) {
            throw new \RuntimeException('DevelopmentTenantSeeder so pode ser executado em local ou testing.');
        }

        $this->seedTenant(
            slug: 'lojadopai',
            name: 'Loja do Pai',
            whatsapp: '5511999999999',
            instagram: '@lojadopai',
            segment: 'fashion',
            plan: 'basic',
            ownerEmail: 'dono@lojadopai.com',
            memberEmail: 'funcionario@lojadopai.com'
        );

        $this->seedTenant(
            slug: 'minhaloja',
            name: 'Minha Loja',
            whatsapp: '5511888888888',
            instagram: null,
            segment: 'fashion',
            plan: 'plus',
            ownerEmail: 'dono@minhaloja.com',
            memberEmail: 'funcionario@minhaloja.com'
        );

        $this->seedTenant(
            slug: 'artesanato-demo',
            name: 'Ateliê Demonstração',
            whatsapp: '5511777777777',
            instagram: '@ateliedemonstracao',
            segment: 'crafts',
            plan: 'plus',
            ownerEmail: 'dono@artesanato.local',
            memberEmail: 'equipe@artesanato.local'
        );

        $this->seedTenant(
            slug: 'autopecas-demo',
            name: 'Autopeças Demonstração',
            whatsapp: '5511555555555',
            instagram: '@autopecasdemonstracao',
            segment: 'auto_parts',
            plan: 'plus',
            ownerEmail: 'dono@autopecas.local',
            memberEmail: 'equipe@autopecas.local'
        );

        $this->seedTenant(
            slug: 'cosmeticos-demo',
            name: 'Beleza & Perfumes Demonstração',
            whatsapp: '5511444444444',
            instagram: '@belezaperfumesdemo',
            segment: 'beauty',
            plan: 'plus',
            ownerEmail: 'dono@cosmeticos.local',
            memberEmail: 'equipe@cosmeticos.local'
        );

        $this->seedCustomers();

        $this->command->info('Usuarios de teste criados. Consulte README.md para as credenciais.');
    }

    private function seedTenant(
        string $slug,
        string $name,
        string $whatsapp,
        ?string $instagram,
        string $segment,
        string $plan,
        string $ownerEmail,
        string $memberEmail
    ): void {
        $tenant = Tenant::updateOrCreate(
            ['slug' => $slug],
            [
                'name' => $name,
                'whatsapp' => $whatsapp,
                'instagram' => $instagram,
                'business_segment' => $segment,
                'active' => true,
                'plan' => $plan,
            ]
        );

        if ($tenant->created_at === null) {
            $tenant->forceFill(['created_at' => now()])->save();
        }

        Subscription::updateOrCreate(
            ['tenant_id' => $tenant->id],
            [
                'plan' => $plan,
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
                'name' => 'Funcionário(a) ' . $name,
                'password' => Hash::make('password'),
                'role' => 'tenant_member',
                'active' => true,
                'email_verified_at' => now(),
            ]
        );

        $this->seedProductsAndOrders($tenant);
    }

    private function seedCustomers(): void
    {
        foreach ([
            ['name' => 'Cliente Teste', 'email' => 'cliente@teste.com', 'phone' => '5511977777777'],
            ['name' => 'Maria Compradora', 'email' => 'maria@teste.com', 'phone' => '5511966666666'],
        ] as $customerData) {
            $customer = Customer::updateOrCreate(
                ['email' => $customerData['email']],
                [
                    'name' => $customerData['name'],
                    'phone' => $customerData['phone'],
                    'password' => 'password',
                    'active' => true,
                ]
            );

            $customer->forceFill(['email_verified_at' => now()])->save();
        }
    }

    private function seedProductsAndOrders(Tenant $tenant): void
    {
        // Limpar dados antigos
        OrderItem::query()->whereIn(
            'order_id',
            Order::query()->where('tenant_id', $tenant->id)->pluck('id')
        )->delete();

        Order::query()->where('tenant_id', $tenant->id)->delete();

        $products = collect();

        // Criar produtos fixos
        for ($index = 1; $index <= 10; $index++) {
            $price = 29.90 + ($index * 5);

            $profile = match ($tenant->business_segment) {
                'crafts' => [
                    'name' => "Peça artesanal {$index}",
                    'category' => 'Artesanato',
                    'attributes' => ['material' => 'Material artesanal', 'personalization_options' => 'Cor e nome'],
                    'made_to_order' => true,
                    'production_days' => 5,
                ],
                'auto_parts' => [
                    'name' => "Farol e peça {$index}",
                    'category' => 'Autopeças',
                    'attributes' => ['brand' => 'Marca demo', 'part_number' => "REF-{$index}", 'vehicle_make' => 'Chevrolet', 'vehicle_model' => 'Onix'],
                    'made_to_order' => false,
                    'production_days' => null,
                ],
                'beauty' => [
                    'name' => "Perfume e cosmético {$index}",
                    'category' => $index % 2 === 0 ? 'Cosméticos' : 'Perfumes',
                    'attributes' => [
                        'brand' => 'Marca demo',
                        'product_type' => $index % 2 === 0 ? 'Hidratante' : 'Perfume',
                        'fragrance_family' => 'Floral',
                        'concentration' => 'Eau de Parfum',
                        'volume_ml' => '100',
                        'target_audience' => 'Unissex',
                    ],
                    'made_to_order' => false,
                    'production_days' => null,
                ],
                default => [
                    'name' => "Produto {$index} - {$tenant->name}",
                    'category' => 'Moda',
                    'attributes' => ['material' => 'Algodão'],
                    'made_to_order' => false,
                    'production_days' => null,
                ],
            };

            $product = Product::withTrashed()->updateOrCreate(
                [
                    'tenant_id' => $tenant->id,
                    'slug' => Str::slug("produto-{$index}-{$tenant->slug}"),
                ],
                [
                    'name' => $profile['name'],
                    'price' => number_format($price, 2, '.', ''),
                    'description' => "Descrição do produto {$index}",
                    'images' => [],
                    'sizes' => ['P', 'M', 'G'],
                    'sku' => strtoupper(substr($tenant->slug, 0, 8)).'-'.str_pad((string) $index, 3, '0', STR_PAD_LEFT),
                    'category' => $profile['category'],
                    'attributes' => $profile['attributes'],
                    'made_to_order' => $profile['made_to_order'],
                    'production_days' => $profile['production_days'],
                    'stock' => 10 + $index,
                    'active' => $index <= 5,
                ]
            );

            if ($product->trashed()) {
                $product->restore();
            }

            $products->push($product);
        }

        $statuses = ['new', 'paid', 'shipped', 'delivered', 'paid'];

        // Criar pedidos fixos
        for ($orderIndex = 0; $orderIndex < 5; $orderIndex++) {
            $order = Order::create([
                'tenant_id' => $tenant->id,
                'customer_name' => "Cliente {$orderIndex}",
                'customer_phone' => "55119999999{$orderIndex}",
                'status' => $statuses[$orderIndex],
                'total' => 0,
            ]);

            $items = $products->slice(0, ($orderIndex % 3) + 1);

            $total = 0;

            foreach ($items as $product) {
                $quantity = ($orderIndex % 3) + 1;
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
