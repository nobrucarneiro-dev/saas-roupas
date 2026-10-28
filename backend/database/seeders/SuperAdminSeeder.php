<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class SuperAdminSeeder extends Seeder
{
    public function run(): void
    {
        if (! app()->environment(['local', 'testing'])) {
            throw new \RuntimeException('SuperAdminSeeder com credencial padrao so pode ser executado em local ou testing.');
        }

        User::updateOrCreate(
            ['email' => 'admin@feirafy.com.br'],
            [
                'name'              => 'Super Admin',
                'password'          => Hash::make('Admin@Senha123'), // TROCAR EM PRODUÇÃO
                'role'              => 'super_admin',
                'tenant_id'         => null,
                'active'            => true,
                'email_verified_at' => now(),
            ]
        );
        
        $this->command->info('✅ Super Admin criado: admin@feirafy.com.br');
    }
}
