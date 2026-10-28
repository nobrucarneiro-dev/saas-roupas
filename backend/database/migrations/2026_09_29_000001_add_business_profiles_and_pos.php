<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tenants', function (Blueprint $table) {
            $table->string('business_segment', 30)->default('fashion');
        });

        Schema::table('products', function (Blueprint $table) {
            $table->string('sku', 80)->nullable();
            $table->string('barcode', 80)->nullable();
            $table->string('category', 100)->nullable();
            $table->json('attributes')->nullable();
            $table->boolean('made_to_order')->default(false);
            $table->unsignedSmallInteger('production_days')->nullable();
            $table->unique(['tenant_id', 'sku']);
            $table->unique(['tenant_id', 'barcode']);
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->string('sales_channel', 20)->default('online');
            $table->string('payment_method', 30)->nullable();
            $table->decimal('discount', 10, 2)->default(0);
            $table->timestamp('paid_at')->nullable();
            $table->index(['tenant_id', 'sales_channel', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropIndex(['tenant_id', 'sales_channel', 'created_at']);
            $table->dropColumn(['sales_channel', 'payment_method', 'discount', 'paid_at']);
        });

        Schema::table('products', function (Blueprint $table) {
            $table->dropUnique(['tenant_id', 'sku']);
            $table->dropUnique(['tenant_id', 'barcode']);
            $table->dropColumn(['sku', 'barcode', 'category', 'attributes', 'made_to_order', 'production_days']);
        });

        Schema::table('tenants', function (Blueprint $table) {
            $table->dropColumn('business_segment');
        });
    }
};
