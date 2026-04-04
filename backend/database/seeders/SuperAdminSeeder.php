<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class SuperAdminSeeder extends Seeder
{
    public function run(): void
    {
        User::firstOrCreate(
            ['email' => 'admin@saas-bras.com'],
            [
                'name'              => 'Super Admin',
                'password'          => Hash::make('Admin@12345'),
                'role'              => 'super_admin',
                'tenant_id'         => null,
                'active'            => true,
                'email_verified_at' => now(),
            ]
        );
    }
}
