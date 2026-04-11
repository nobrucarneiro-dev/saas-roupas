<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->index(['tenant_id', 'active'], 'products_tenant_active_idx');
            $table->unique(['tenant_id', 'slug'], 'products_tenant_slug_unique');
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->index(['tenant_id', 'status'], 'orders_tenant_status_idx');
        });

        Schema::table('product_events', function (Blueprint $table) {
            $table->index(['tenant_id', 'created_at'], 'product_events_tenant_created_at_idx');
        });
    }

    public function down(): void
    {
        Schema::table('product_events', function (Blueprint $table) {
            $table->dropIndex('product_events_tenant_created_at_idx');
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->dropIndex('orders_tenant_status_idx');
        });

        Schema::table('products', function (Blueprint $table) {
            $table->dropUnique('products_tenant_slug_unique');
            $table->dropIndex('products_tenant_active_idx');
        });
    }
};
