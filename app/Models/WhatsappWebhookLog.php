<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WhatsappWebhookLog extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'whatsapp_business_account_id',
        'event_type',
        'payload',
        'processed',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'payload' => 'array',
            'processed' => 'boolean',
            'created_at' => 'datetime',
        ];
    }

    protected static function boot(): void
    {
        parent::boot();

        static::creating(function ($model) {
            $model->created_at = $model->created_at ?? now();
        });
    }

    public function waba(): BelongsTo
    {
        return $this->belongsTo(WhatsappBusinessAccount::class);
    }
}