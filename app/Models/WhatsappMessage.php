<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WhatsappMessage extends Model
{
    protected $fillable = [
        'conversation_id',
        'message_id',
        'from',
        'body',
        'type',
        'media_url',
        'status',
        'is_incoming',
        'sent_at',
    ];

    protected function casts(): array
    {
        return [
            'media_url' => 'array',
            'is_incoming' => 'boolean',
            'sent_at' => 'datetime',
        ];
    }

    public function conversation(): BelongsTo
    {
        return $this->belongsTo(WhatsappConversation::class, 'conversation_id');
    }
}