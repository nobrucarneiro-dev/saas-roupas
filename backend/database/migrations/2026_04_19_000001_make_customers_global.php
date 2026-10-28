<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Em caso de e-mails duplicados entre tenants, manter apenas o registro
        // mais antigo. A implementação via query builder funciona tanto no
        // PostgreSQL (produção) quanto no SQLite (testes).
        $duplicateEmails = DB::table('customers')
            ->select('email')
            ->groupBy('email')
            ->havingRaw('COUNT(*) > 1')
            ->pluck('email');

        foreach ($duplicateEmails as $email) {
            $idToKeep = DB::table('customers')
                ->where('email', $email)
                ->orderByRaw('CASE WHEN created_at IS NULL THEN 1 ELSE 0 END')
                ->orderBy('created_at')
                ->orderBy('id')
                ->value('id');

            DB::table('customers')
                ->where('email', $email)
                ->where('id', '!=', $idToKeep)
                ->delete();
        }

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
