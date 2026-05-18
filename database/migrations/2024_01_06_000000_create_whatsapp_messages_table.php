<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('whatsapp_messages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('conversation_id')->constrained('whatsapp_conversations')->onDelete('cascade');
            $table->string('message_id')->unique()->nullable();
            $table->string('from'); // 'business' or 'customer'
            $table->text('body');
            $table->string('type')->default('text'); // text, image, audio, video, document
            $table->json('media_url')->nullable();
            $table->string('status')->nullable(); // sent, delivered, read, failed
            $table->boolean('is_incoming')->default(false);
            $table->timestamp('sent_at')->nullable();
            $table->timestamps();

            $table->index('conversation_id');
            $table->index('message_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('whatsapp_messages');
    }
};