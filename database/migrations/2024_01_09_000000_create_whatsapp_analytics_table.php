<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('whatsapp_analytics', function (Blueprint $table) {
            $table->id();
            $table->foreignId('whatsapp_business_account_id')->constrained()->onDelete('cascade');
            $table->date('date');
            $table->integer('messages_sent')->default(0);
            $table->integer('messages_received')->default(0);
            $table->integer('conversations_started')->default(0);
            $table->integer('conversations_ended')->default(0);
            $table->integer('templates_used')->default(0);
            $table->timestamps();

            $table->unique(['whatsapp_business_account_id', 'date']);
            $table->index('whatsapp_business_account_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('whatsapp_analytics');
    }
};