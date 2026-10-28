<?php

namespace Database\Seeders;

use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class PreviewAccessSeeder extends Seeder
{
    public function run(): void
    {
        $host = parse_url((string) config('app.url'), PHP_URL_HOST);
        $password = (string) env('FEIRAFY_PREVIEW_PASSWORD', '');

        if (! is_string($host) || ! str_contains($host, 'feirafy-preview')) {
            throw new \RuntimeException('PreviewAccessSeeder so pode ser executado no ambiente de previa do Feirafy.');
        }

        if ($password === '') {
            throw new \RuntimeException('Defina FEIRAFY_PREVIEW_PASSWORD apenas durante a execucao do seeder.');
        }

        foreach ($this->accounts() as $account) {
            $tenant = Tenant::firstOrCreate(
                ['slug' => $account['slug']],
                [
                    'name' => $account['name'],
                    'whatsapp' => $account['whatsapp'],
                    'instagram' => $account['instagram'],
                    'business_segment' => $account['segment'],
                    'active' => true,
                    'plan' => 'plus',
                ]
            );

            $tenant->forceFill([
                'business_segment' => $account['segment'],
                'active' => true,
            ])->save();

            Subscription::updateOrCreate(
                ['tenant_id' => $tenant->id],
                [
                    'plan' => $tenant->plan ?: 'plus',
                    'status' => 'active',
                    'expires_at' => now()->addYear(),
                ]
            );

            foreach ([
                ['email' => $account['owner'], 'role' => 'tenant_owner', 'label' => 'Dono(a)'],
                ['email' => $account['member'], 'role' => 'tenant_member', 'label' => 'Equipe'],
            ] as $userData) {
                User::updateOrCreate(
                    ['email' => $userData['email']],
                    [
                        'tenant_id' => $tenant->id,
                        'name' => $userData['label'].' '.$account['name'],
                        'password' => Hash::make($password),
                        'role' => $userData['role'],
                        'active' => true,
                        'email_verified_at' => now(),
                    ]
                );
            }
        }

        $this->command?->info('Acessos ficticios da previa criados ou atualizados.');
    }

    /**
     * @return array<int, array<string, string|null>>
     */
    private function accounts(): array
    {
        return [
            [
                'slug' => 'loja-teste',
                'name' => 'Loja Teste Feirafy',
                'whatsapp' => '5511900000000',
                'instagram' => '@feirafyteste',
                'segment' => 'fashion',
                'owner' => 'lojista.teste@feirafy.local',
                'member' => 'equipe.teste@feirafy.local',
            ],
            [
                'slug' => 'artesanato-demo',
                'name' => 'Atelie Demonstracao',
                'whatsapp' => '5511777777777',
                'instagram' => '@ateliedemonstracao',
                'segment' => 'crafts',
                'owner' => 'dono@artesanato.local',
                'member' => 'equipe@artesanato.local',
            ],
            [
                'slug' => 'autopecas-demo',
                'name' => 'Autopecas Demonstracao',
                'whatsapp' => '5511555555555',
                'instagram' => '@autopecasdemonstracao',
                'segment' => 'auto_parts',
                'owner' => 'dono@autopecas.local',
                'member' => 'equipe@autopecas.local',
            ],
            [
                'slug' => 'cosmeticos-demo',
                'name' => 'Beleza e Perfumes Demonstracao',
                'whatsapp' => '5511444444444',
                'instagram' => '@belezaperfumesdemo',
                'segment' => 'beauty',
                'owner' => 'dono@cosmeticos.local',
                'member' => 'equipe@cosmeticos.local',
            ],
        ];
    }
}
