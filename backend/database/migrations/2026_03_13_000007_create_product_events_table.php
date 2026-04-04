<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('product_events', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('tenant_id');
            $table->foreign('tenant_id')->references('id')->on('tenants')->onDelete('cascade');
            $table->uuid('product_id');
            $table->foreign('product_id')->references('id')->on('products')->onDelete('cascade');
            $table->enum('action', ['view', 'whatsapp_click', 'checkout_start', 'purchase']);
            $table->timestamp('created_at')->useCurrent();

            $table->index('tenant_id');
            $table->index('product_id');
            $table->index('action');
            $table->index(['tenant_id', 'action']);
            $table->index(['product_id', 'action']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('product_events');
    }
};
