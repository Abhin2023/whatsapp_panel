<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WhatsappMessageTemplate extends Model
{
    protected $fillable = [
        'whatsapp_business_account_id',
        'template_id',
        'name',
        'body',
        'language',
        'category',
        'status',
        'components',
        'meta_template_id',
    ];

    protected function casts(): array
    {
        return [
            'components' => 'array',
        ];
    }

    public function waba(): BelongsTo
    {
        return $this->belongsTo(WhatsappBusinessAccount::class, 'whatsapp_business_account_id');
    }
}