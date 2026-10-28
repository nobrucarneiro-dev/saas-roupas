<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tenants', function (Blueprint $table) {
            $table->boolean('shipping_pickup_enabled')->default(false);
            $table->string('shipping_pickup_address')->nullable();
            $table->boolean('shipping_local_enabled')->default(false);
            $table->decimal('shipping_local_fee', 10, 2)->default(0);
            $table->boolean('shipping_arrange_enabled')->default(false);
            $table->boolean('shipping_national_enabled')->default(true);
        });
    }

    public function down(): void
    {
        Schema::table('tenants', function (Blueprint $table) {
            $table->dropColumn([
                'shipping_pickup_enabled',
                'shipping_pickup_address',
                'shipping_local_enabled',
                'shipping_local_fee',
                'shipping_arrange_enabled',
                'shipping_national_enabled',
            ]);
        });
    }
};
