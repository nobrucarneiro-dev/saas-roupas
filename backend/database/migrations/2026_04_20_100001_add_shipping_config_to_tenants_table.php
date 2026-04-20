<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tenants', function (Blueprint $table) {
            $table->string('shipping_origin_cep', 9)->nullable()->after('logo');
            $table->decimal('shipping_default_weight', 8, 2)->default(0.30)->after('shipping_origin_cep');
            $table->integer('shipping_default_height')->default(2)->after('shipping_default_weight');
            $table->integer('shipping_default_width')->default(11)->after('shipping_default_height');
            $table->integer('shipping_default_length')->default(16)->after('shipping_default_width');
        });
    }

    public function down(): void
    {
        Schema::table('tenants', function (Blueprint $table) {
            $table->dropColumn([
                'shipping_origin_cep',
                'shipping_default_weight',
                'shipping_default_height',
                'shipping_default_width',
                'shipping_default_length',
            ]);
        });
    }
};
