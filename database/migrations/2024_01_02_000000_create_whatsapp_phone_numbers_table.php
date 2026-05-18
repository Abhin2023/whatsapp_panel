<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('whatsapp_phone_numbers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('whatsapp_business_account_id')->constrained()->onDelete('cascade');
            $table->string('phone_number_id')->unique();
            $table->string('display_phone_number');
            $table->string('verified_name')->nullable();
            $table->string('quality_rating', 20)->nullable();
            $table->string('code_verification_status', 50)->nullable();
            $table->string('platform_type', 50)->nullable();
            $table->string('migration_status', 50)->nullable();
            $table->timestamps();

            $table->index('whatsapp_business_account_id');
            $table->index('phone_number_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('whatsapp_phone_numbers');
    }
};