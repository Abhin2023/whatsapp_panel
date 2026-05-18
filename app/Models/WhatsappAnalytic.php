<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WhatsappAnalytic extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'whatsapp_business_account_id',
        'date',
        'messages_sent',
        'messages_received',
        'conversations_started',
        'conversations_ended',
        'templates_used',
    ];

    protected function casts(): array
    {
        return [
            'date' => 'date',
            'messages_sent' => 'integer',
            'messages_received' => 'integer',
            'conversations_started' => 'integer',
            'conversations_ended' => 'integer',
            'templates_used' => 'integer',
        ];
    }

    public function waba(): BelongsTo
    {
        return $this->belongsTo(WhatsappBusinessAccount::class, 'whatsapp_business_account_id');
    }
}