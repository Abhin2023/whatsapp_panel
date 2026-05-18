<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class WhatsappConversation extends Model
{
    protected $fillable = [
        'whatsapp_business_account_id',
        'phone_number_id',
        'customer_phone',
        'customer_name',
        'status',
        'last_message_at',
    ];

    protected function casts(): array
    {
        return [
            'last_message_at' => 'datetime',
        ];
    }

    public function waba(): BelongsTo
    {
        return $this->belongsTo(WhatsappBusinessAccount::class, 'whatsapp_business_account_id');
    }

    public function messages(): HasMany
    {
        return $this->hasMany(WhatsappMessage::class, 'conversation_id');
    }

    public function lastMessage()
    {
        return $this->hasOne(WhatsappMessage::class, 'conversation_id')->latest()->limit(1);
    }

    public function lastIncomingMessage()
    {
        return $this->hasOne(WhatsappMessage::class, 'conversation_id')
            ->where('is_incoming', true)
            ->latest('created_at');
    }
}