<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Em caso de emails duplicados entre tenants, manter apenas o registro mais antigo
        DB::statement("
            DELETE FROM customers
            WHERE id NOT IN (
                SELECT DISTINCT ON (email) id
                FROM customers
                ORDER BY email, created_at ASC NULLS LAST
            )
        ");

        Schema::table('customers', function (Blueprint $table) {
            $table->dropForeign(['tenant_id']);
            $table->dropUnique(['tenant_id', 'email']);
            $table->dropColumn('tenant_id');
            $table->unique('email');
        });
    }

    public function down(): void
    {
        Schema::table('customers', function (Blueprint $table) {
            $table->dropUnique(['email']);
            $table->uuid('tenant_id')->nullable()->after('id');
        });

        // Restaurar FK e unique composto — requer preenchimento manual de tenant_id
        Schema::table('customers', function (Blueprint $table) {
            $table->foreign('tenant_id')->references('id')->on('tenants')->cascadeOnDelete();
            $table->unique(['tenant_id', 'email']);
        });
    }
};
