<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('whatsapp_business_accounts', function (Blueprint $table) {
            $table->string('phone_number_id')->nullable()->after('waba_id');
            $table->string('app_id')->nullable()->after('phone_number_id');
            $table->text('app_secret')->nullable()->after('app_id');
            $table->string('webhook_token')->unique()->nullable()->after('app_secret');
            $table->enum('connection_type', ['embedded', 'manual'])->default('embedded')->after('webhook_token');
        });
    }

    public function down(): void
    {
        Schema::table('whatsapp_business_accounts', function (Blueprint $table) {
            $table->dropColumn(['phone_number_id', 'app_id', 'app_secret', 'webhook_token', 'connection_type']);
        });
    }
};
