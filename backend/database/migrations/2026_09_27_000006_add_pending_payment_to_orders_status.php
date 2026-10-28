<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() === 'sqlite') {
            Schema::table('orders', function (Blueprint $table) {
                $table->enum('status', ['new', 'pending_payment', 'paid', 'shipped', 'delivered', 'cancelled'])
                    ->default('new')
                    ->change();
            });

            return;
        }

        DB::statement('ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check');
        DB::statement("ALTER TABLE orders ADD CONSTRAINT orders_status_check CHECK (status IN ('new', 'pending_payment', 'paid', 'shipped', 'delivered', 'cancelled'))");
    }

    public function down(): void
    {
        DB::table('orders')->where('status', 'pending_payment')->update(['status' => 'new']);

        if (DB::getDriverName() === 'sqlite') {
            Schema::table('orders', function (Blueprint $table) {
                $table->enum('status', ['new', 'paid', 'shipped', 'delivered', 'cancelled'])
                    ->default('new')
                    ->change();
            });

            return;
        }

        DB::statement('ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check');
        DB::statement("ALTER TABLE orders ADD CONSTRAINT orders_status_check CHECK (status IN ('new', 'paid', 'shipped', 'delivered', 'cancelled'))");
    }
};
