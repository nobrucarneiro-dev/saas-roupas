<?php

namespace Database\Seeders;

use App\Models\Product;
use App\Models\Tenant;
use Illuminate\Database\Seeder;

class ProductSeeder extends Seeder
{
    public function run(): void
    {
        $tenant = Tenant::where('slug', 'oliveira')->first();

        if (!$tenant) {
            $this->command->error('❌ Tenant oliveira não encontrado. Execute TenantPilotoSeeder primeiro.');
            return;
        }

        $produtos = [
            [
                'name' => 'Camiseta Básica Branca',
                'slug' => 'camiseta-basica-branca',
                'price' => 39.90,
                'description' => 'Camiseta 100% algodão, confortável e versátil. Perfeita para o dia a dia.',
                'images' => ['https://placehold.co/600x600/white/gray?text=Camiseta+Branca'],
                'sizes' => ['P', 'M', 'G', 'GG'],
                'stock' => 50,
                'active' => true,
            ],
            [
                'name' => 'Calça Jeans Masculina',
                'slug' => 'calca-jeans-masculina',
                'price' => 89.90,
                'description' => 'Calça jeans de alta qualidade, corte moderno e confortável. Diversos tamanhos disponíveis.',
                'images' => ['https://placehold.co/600x600/blue/white?text=Calça+Jeans'],
                'sizes' => ['38', '40', '42', '44', '46'],
                'stock' => 30,
                'active' => true,
            ],
            [
                'name' => 'Vestido Floral Feminino',
                'slug' => 'vestido-floral-feminino',
                'price' => 129.90,
                'description' => 'Vestido leve e elegante com estampa floral. Ideal para eventos casuais e passeios.',
                'images' => ['https://placehold.co/600x600/pink/white?text=Vestido+Floral'],
                'sizes' => ['P', 'M', 'G'],
                'stock' => 25,
                'active' => true,
            ],
            [
                'name' => 'Jaqueta Jeans Unissex',
                'slug' => 'jaqueta-jeans-unissex',
                'price' => 149.90,
                'description' => 'Jaqueta jeans clássica, perfeita para compor looks casuais. Conforto e estilo.',
                'images' => ['https://placehold.co/600x600/navy/white?text=Jaqueta+Jeans'],
                'sizes' => ['P', 'M', 'G', 'GG'],
                'stock' => 20,
                'active' => true,
            ],
            [
                'name' => 'Tênis Casual Preto',
                'slug' => 'tenis-casual-preto',
                'price' => 179.90,
                'description' => 'Tênis casual confortável para uso diário. Solado resistente e design moderno.',
                'images' => ['https://placehold.co/600x600/black/white?text=Tênis+Preto'],
                'sizes' => ['37', '38', '39', '40', '41', '42', '43'],
                'stock' => 40,
                'active' => true,
            ],
        ];

        foreach ($produtos as $produtoData) {
            Product::firstOrCreate(
                [
                    'tenant_id' => $tenant->id,
                    'slug' => $produtoData['slug'],
                ],
                array_merge($produtoData, ['tenant_id' => $tenant->id])
            );
        }

        $this->command->info('✅ 5 produtos criados para a Loja Oliveira');
        $this->command->info('   Total de produtos: ' . Product::where('tenant_id', $tenant->id)->count());
    }
}
