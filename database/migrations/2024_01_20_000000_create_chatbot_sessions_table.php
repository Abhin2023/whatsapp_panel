<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('chatbot_sessions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('chatbot_id')->constrained()->onDelete('cascade');
            $table->string('phone');
            $table->string('current_node_id')->nullable();
            $table->json('context')->nullable();
            $table->enum('status', ['active', 'completed', 'expired'])->default('active');
            $table->timestamp('last_interaction_at')->nullable();
            $table->timestamps();

            $table->index(['chatbot_id', 'phone', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('chatbot_sessions');
    }
};
