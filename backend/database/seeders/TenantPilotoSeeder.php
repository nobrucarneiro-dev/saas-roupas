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
        $tenant = Tenant::firstOrCreate(
            ['slug' => 'lojadopai'],
            [
                'name'      => 'Loja do Pai',
                'whatsapp'  => '5511999999999',
                'instagram' => '@lojadopai',
                'active'    => true,
            ]
        );

        User::firstOrCreate(
            ['email' => 'dono@lojadopai.com'],
            [
                'name'              => 'Dono da Loja',
                'password'          => Hash::make('Dono@12345'),
                'role'              => 'tenant_owner',
                'tenant_id'         => $tenant->id,
                'active'            => true,
                'email_verified_at' => now(),
            ]
        );

        Subscription::firstOrCreate(
            ['tenant_id' => $tenant->id],
            [
                'plan'       => 'basic',
                'status'     => 'trial',
                'expires_at' => now()->addDays(30),
            ]
        );
    }
}
