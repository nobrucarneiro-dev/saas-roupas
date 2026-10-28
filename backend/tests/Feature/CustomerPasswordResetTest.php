<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\Tenant;
use App\Notifications\CustomerResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Tests\TestCase;

class CustomerPasswordResetTest extends TestCase
{
    use RefreshDatabase;

    private function createStore(): Tenant
    {
        return Tenant::create([
            'name' => 'Loja Teste',
            'slug' => 'loja-teste',
            'whatsapp' => '11999999999',
            'active' => true,
        ]);
    }

    public function test_customer_receives_store_specific_reset_link(): void
    {
        Notification::fake();
        $this->createStore();

        $customer = Customer::create([
            'name' => 'Cliente',
            'email' => 'cliente@example.com',
            'password' => 'senha-antiga',
            'active' => true,
        ]);

        $this->postJson('/api/loja-teste/auth/esqueci-senha', [
            'email' => 'CLIENTE@example.com',
        ])->assertOk();

        Notification::assertSentTo(
            $customer,
            CustomerResetPassword::class,
            function (CustomerResetPassword $notification) use ($customer): bool {
                $url = $notification->toMail($customer)->actionUrl;

                return str_contains($url, '/loja-teste/resetar-senha')
                    && str_contains($url, 'email=cliente%40example.com');
            }
        );
    }

    public function test_customer_can_reset_password_with_valid_token(): void
    {
        $this->createStore();

        $customer = Customer::create([
            'name' => 'Cliente',
            'email' => 'cliente@example.com',
            'password' => 'senha-antiga',
            'active' => true,
        ]);

        $token = Password::broker('customers')->createToken($customer);

        $this->postJson('/api/loja-teste/auth/resetar-senha', [
            'email' => 'CLIENTE@example.com',
            'token' => $token,
            'password' => 'nova-senha-segura',
            'password_confirmation' => 'nova-senha-segura',
        ])->assertOk();

        $this->assertTrue(Hash::check('nova-senha-segura', $customer->fresh()->password));
    }
}
