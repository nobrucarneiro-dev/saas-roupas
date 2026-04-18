<?php

namespace Database\Seeders;

use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class TenantPilotoSeeder extends Seeder
{
    public function run(): void
    {
        // Tenant piloto: Loja Oliveira (plano plus)
        $tenant = Tenant::firstOrCreate(
            ['slug' => 'oliveira'],
            [
                'name'      => 'Loja Oliveira',
                'whatsapp'  => '5511987654321',
                'instagram' => '@lojaoliveiraoficial',
                'active'    => true,
                'plan'      => 'plus', // Plano completo para tenant piloto
            ]
        );

        // Owner do tenant
        $owner = User::firstOrCreate(
            ['email' => 'dono@lojaoliveiraoficial.com.br'],
            [
                'name'              => 'Dono Oliveira',
                'password'          => Hash::make('Oliveira@123'), // TROCAR EM PRODUÇÃO
                'role'              => 'tenant_owner',
                'tenant_id'         => $tenant->id,
                'active'            => true,
                'email_verified_at' => now(),
            ]
        );

        // Subscription ativa (plano plus)
        Subscription::firstOrCreate(
            ['tenant_id' => $tenant->id],
            [
                'plan'       => 'plus',
                'status'     => 'active',
                'expires_at' => now()->addYear(), // 1 ano de validade
            ]
        );
        
        $this->command->info('✅ Tenant Oliveira criado: oliveira');
        $this->command->info('   URL: https://feirafy.com.br/oliveira');
        $this->command->info('   Login: dono@lojaoliveiraoficial.com.br');
        $this->command->info('   Plano: Plus');
    }
}
