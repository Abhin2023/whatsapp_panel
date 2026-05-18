<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Tenant extends Model
{
    protected $fillable = [
        'name',
        'slug',
        'email',
        'phone',
        'address',
        'logo',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }

    public function users(): HasMany
    {
        return $this->hasMany(User::class, 'tenant_id');
    }

    public function wabas(): HasManyThrough
    {
        return $this->hasManyThrough(
            WhatsappBusinessAccount::class,
            User::class,
            'tenant_id',
            'user_id',
            'id',
            'id'
        );
    }

    public function subscription(): HasOne
    {
        return $this->hasOne(Subscription::class)->latestOfMany();
    }

    public function isActive(): bool
    {
        if ($this->status !== 'active') {
            return false;
        }
        $subscription = $this->subscription;
        if ($subscription && $subscription->isExpired()) {
            return false;
        }
        return true;
    }

    public function canAddUser(): bool
    {
        $subscription = $this->subscription;
        if (!$subscription || $subscription->status !== 'active') {
            return false;
        }
        if ($subscription->max_users === -1) {
            return true;
        }
        return $this->users()->count() < $subscription->max_users;
    }

    public function canAddWaba(): bool
    {
        $subscription = $this->subscription;
        if (!$subscription || $subscription->status !== 'active') {
            return false;
        }
        if ($subscription->max_wabas === -1) {
            return true;
        }
        return $this->wabas()->count() < $subscription->max_wabas;
    }

    public static function generateSlug(string $name): string
    {
        $slug = strtolower(trim(preg_replace('/[^a-zA-Z0-9-]/', '-', $name)));
        $slug = preg_replace('/-+/', '-', $slug);
        
        $exists = static::where('slug', $slug)->exists();
        if ($exists) {
            $slug = $slug . '-' . time();
        }
        
        return $slug;
    }
}