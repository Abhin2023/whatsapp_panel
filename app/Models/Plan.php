<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Plan extends Model
{
    protected $fillable = [
        'name',
        'slug',
        'description',
        'price',
        'billing_cycle',
        'max_users',
        'max_wabas',
        'max_messages',
        'max_contacts',
        'has_api_access',
        'has_webhooks',
        'has_multiple_wabas',
        'is_active',
        'is_featured',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'has_api_access' => 'boolean',
            'has_webhooks' => 'boolean',
            'has_multiple_wabas' => 'boolean',
            'is_active' => 'boolean',
            'is_featured' => 'boolean',
        ];
    }

    public function subscriptions(): HasMany
    {
        return $this->hasMany(Subscription::class, 'plan_id');
    }

    public function toSubscriptionArray(): array
    {
        return [
            'plan_name' => $this->name,
            'plan_id' => $this->id,
            'price' => $this->price,
            'billing_cycle' => $this->billing_cycle,
            'max_users' => $this->max_users,
            'max_wabas' => $this->max_wabas,
            'max_messages' => $this->max_messages,
            'has_api_access' => $this->has_api_access,
            'has_webhooks' => $this->has_webhooks,
        ];
    }

    public static function getDefaultPlan(): ?self
    {
        return static::where('slug', 'free')->first() ?? static::first();
    }

    public static function seedPlans(): void
    {
        $plans = [
            [
                'name' => 'Free',
                'slug' => 'free',
                'description' => 'Perfect for testing',
                'price' => 0,
                'billing_cycle' => 'lifetime',
                'max_users' => 1,
                'max_wabas' => 1,
                'max_messages' => 100,
                'max_contacts' => 50,
                'has_api_access' => false,
                'has_webhooks' => false,
                'has_multiple_wabas' => false,
                'is_active' => true,
                'is_featured' => false,
                'sort_order' => 1,
            ],
            [
                'name' => 'Starter',
                'slug' => 'starter',
                'description' => 'For small businesses',
                'price' => 19.99,
                'billing_cycle' => 'monthly',
                'max_users' => 3,
                'max_wabas' => 2,
                'max_messages' => 1000,
                'max_contacts' => 500,
                'has_api_access' => true,
                'has_webhooks' => false,
                'has_multiple_wabas' => false,
                'is_active' => true,
                'is_featured' => false,
                'sort_order' => 2,
            ],
            [
                'name' => 'Professional',
                'slug' => 'professional',
                'description' => 'For growing businesses',
                'price' => 49.99,
                'billing_cycle' => 'monthly',
                'max_users' => 10,
                'max_wabas' => 5,
                'max_messages' => 10000,
                'max_contacts' => 5000,
                'has_api_access' => true,
                'has_webhooks' => true,
                'has_multiple_wabas' => true,
                'is_active' => true,
                'is_featured' => true,
                'sort_order' => 3,
            ],
            [
                'name' => 'Enterprise',
                'slug' => 'enterprise',
                'description' => 'For large organizations',
                'price' => 199.99,
                'billing_cycle' => 'monthly',
                'max_users' => -1,
                'max_wabas' => -1,
                'max_messages' => -1,
                'max_contacts' => -1,
                'has_api_access' => true,
                'has_webhooks' => true,
                'has_multiple_wabas' => true,
                'is_active' => true,
                'is_featured' => false,
                'sort_order' => 4,
            ],
        ];

        foreach ($plans as $planData) {
            static::updateOrCreate(['slug' => $planData['slug']], $planData);
        }
    }
}