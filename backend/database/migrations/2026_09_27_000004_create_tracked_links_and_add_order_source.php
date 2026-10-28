<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tracked_links', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('tenant_id');
            $table->uuid('product_id')->nullable();
            $table->string('code', 12)->unique();
            $table->string('source', 50);
            $table->string('campaign', 80)->nullable();
            $table->unsignedBigInteger('clicks')->default(0);
            $table->timestamps();
            $table->foreign('tenant_id')->references('id')->on('tenants')->cascadeOnDelete();
            $table->foreign('product_id')->references('id')->on('products')->nullOnDelete();
            $table->index(['tenant_id', 'source']);
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->string('source', 50)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('orders', fn (Blueprint $table) => $table->dropColumn('source'));
        Schema::dropIfExists('tracked_links');
    }
};
