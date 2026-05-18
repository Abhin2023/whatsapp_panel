<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('whatsapp_message_templates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('whatsapp_business_account_id')->constrained()->onDelete('cascade');
            $table->string('template_id')->unique()->nullable();
            $table->string('name');
            $table->text('body');
            $table->string('language', 10)->default('en_US');
            $table->string('category'); // MARKETING, UTILITY, AUTHENTICATION
            $table->string('status')->nullable(); // APPROVED, PENDING, REJECTED
            $table->json('components')->nullable();
            $table->string('meta_template_id')->nullable();
            $table->timestamps();

            $table->index('whatsapp_business_account_id');
            $table->index('status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('whatsapp_message_templates');
    }
};