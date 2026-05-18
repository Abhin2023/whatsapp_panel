<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class WhatsappBusinessAccount extends Model
{
    protected $fillable = [
        'user_id',
        'business_id',
        'waba_id',
        'phone_number_id',
        'app_id',
        'app_secret',
        'webhook_token',
        'connection_type',
        'name',
        'timezone_id',
        'currency',
        'access_token',
        'token_expires_at',
    ];

    protected function casts(): array
    {
        return [
            'token_expires_at' => 'datetime',
        ];
    }

    protected $hidden = [
        'access_token',
        'app_secret',
    ];

    public static function generateWebhookToken(): string
    {
        return \Illuminate\Support\Str::uuid()->toString();
    }

    public function getWebhookUrl(): string
    {
        return config('app.url') . '/api/whatsapp/webhook/' . $this->webhook_token;
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function phoneNumbers(): HasMany
    {
        return $this->hasMany(WhatsappPhoneNumber::class, 'whatsapp_business_account_id');
    }

    public function webhookLogs(): HasMany
    {
        return $this->hasMany(WhatsappWebhookLog::class);
    }

    public function conversations(): HasMany
    {
        return $this->hasMany(WhatsappConversation::class, 'whatsapp_business_account_id');
    }

    public function templates(): HasMany
    {
        return $this->hasMany(WhatsappMessageTemplate::class, 'whatsapp_business_account_id');
    }

    public function contacts(): HasMany
    {
        return $this->hasMany(WhatsappContact::class, 'whatsapp_business_account_id');
    }

    public function analytics(): HasMany
    {
        return $this->hasMany(WhatsappAnalytic::class, 'whatsapp_business_account_id');
    }

    public function isTokenExpired(): bool
    {
        return $this->token_expires_at && $this->token_expires_at->isPast();
    }
}