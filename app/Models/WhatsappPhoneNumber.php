<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WhatsappPhoneNumber extends Model
{
    protected $fillable = [
        'whatsapp_business_account_id',
        'phone_number_id',
        'display_phone_number',
        'verified_name',
        'quality_rating',
        'code_verification_status',
        'platform_type',
        'migration_status',
    ];

    public function waba(): BelongsTo
    {
        return $this->belongsTo(WhatsappBusinessAccount::class, 'whatsapp_business_account_id');
    }
}