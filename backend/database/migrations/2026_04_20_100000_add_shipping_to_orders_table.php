<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->string('shipping_method')->nullable()->after('total');
            $table->string('shipping_service')->nullable()->after('shipping_method');
            $table->decimal('shipping_cost', 10, 2)->default(0)->after('shipping_service');
            $table->integer('shipping_delivery_days')->nullable()->after('shipping_cost');
            $table->string('shipping_company')->nullable()->after('shipping_delivery_days');
            
            // Endereço de entrega
            $table->string('shipping_cep', 9)->nullable()->after('customer_phone');
            $table->string('shipping_rua')->nullable()->after('shipping_cep');
            $table->string('shipping_numero')->nullable()->after('shipping_rua');
            $table->string('shipping_complemento')->nullable()->after('shipping_numero');
            $table->string('shipping_bairro')->nullable()->after('shipping_complemento');
            $table->string('shipping_cidade')->nullable()->after('shipping_bairro');
            $table->string('shipping_estado', 2)->nullable()->after('shipping_cidade');
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn([
                'shipping_method',
                'shipping_service',
                'shipping_cost',
                'shipping_delivery_days',
                'shipping_company',
                'shipping_cep',
                'shipping_rua',
                'shipping_numero',
                'shipping_complemento',
                'shipping_bairro',
                'shipping_cidade',
                'shipping_estado',
            ]);
        });
    }
};
