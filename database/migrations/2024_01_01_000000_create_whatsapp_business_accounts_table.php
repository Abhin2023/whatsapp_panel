<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('whatsapp_business_accounts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->string('business_id');
            $table->string('waba_id')->unique();
            $table->string('name');
            $table->string('timezone_id')->nullable();
            $table->string('currency', 10)->nullable();
            $table->text('access_token');
            $table->timestamp('token_expires_at')->nullable();
            $table->timestamps();

            $table->index('user_id');
            $table->index('waba_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('whatsapp_business_accounts');
    }
};