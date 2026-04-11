<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payments', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('order_id');
            $table->foreign('order_id')->references('id')->on('orders')->onDelete('cascade');
            
            $table->string('mp_payment_id')->unique()->nullable();
            $table->string('mp_preference_id')->nullable();
            
            $table->enum('status', [
                'pending',
                'approved',
                'rejected',
                'cancelled',
                'refunded',
                'in_process'
            ])->default('pending');
            
            $table->decimal('amount', 10, 2);
            $table->string('payment_method')->nullable();
            $table->string('payment_type')->nullable();
            
            $table->timestamp('approved_at')->nullable();
            $table->text('status_detail')->nullable();
            
            $table->timestamps();
            
            $table->index('mp_payment_id');
            $table->index('status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payments');
    }
};
