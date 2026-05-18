<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('whatsapp_migrations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->string('source_waba_id')->nullable();
            $table->string('destination_waba_id')->nullable();
            $table->string('migration_intent_id')->nullable();
            $table->string('phone_number_id')->nullable();
            $table->string('status', 50)->nullable();
            $table->json('raw_payload')->nullable();
            $table->timestamps();

            $table->index('user_id');
            $table->index('migration_intent_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('whatsapp_migrations');
    }
};