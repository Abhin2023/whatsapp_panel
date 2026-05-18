<?php

namespace App\Http\Services;

use App\Models\Tenant;
use App\Models\Subscription;
use App\Models\Plan;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class TenantService
{
    public function createTenant(array $data): array
    {
        try {
            return DB::transaction(function () use ($data) {
                $slug = Tenant::generateSlug($data['name']);
                $emailDomain = substr(strrchr($data['email'], '@'), 1);

                $plan = Plan::getDefaultPlan();

                $tenant = Tenant::create([
                    'name' => $data['name'],
                    'slug' => $slug,
                    'email' => $data['email'],
                    'phone' => $data['phone'] ?? null,
                    'address' => $data['address'] ?? null,
                    'status' => 'active',
                ]);

                $subscription = Subscription::create([
                    'tenant_id' => $tenant->id,
                    'plan_name' => $plan->name,
                    'plan_id' => $plan->id,
                    'price' => $plan->price,
                    'billing_cycle' => $plan->billing_cycle,
                    'max_users' => $plan->max_users,
                    'max_wabas' => $plan->max_wabas,
                    'max_messages' => $plan->max_messages,
                    'has_api_access' => $plan->has_api_access,
                    'has_webhooks' => $plan->has_webhooks,
                    'starts_at' => now(),
                    'expires_at' => $plan->billing_cycle === 'lifetime' ? null : now()->addMonth(),
                    'status' => 'active',
                ]);

                $user = User::create([
                    'name' => $data['admin_name'],
                    'email' => $data['email'],
                    'password' => $data['password'],
                    'role' => User::ROLE_ADMIN,
                    'tenant_id' => $tenant->id,
                    'is_active' => true,
                ]);

                Log::info('Tenant created', [
                    'tenant_id' => $tenant->id,
                    'user_id' => $user->id,
                    'plan' => $plan->name,
                ]);

                return [
                    'success' => true,
                    'tenant' => $tenant,
                    'user' => $user,
                    'subscription' => $subscription,
                ];
            });
        } catch (\Exception $e) {
            Log::error('Failed to create tenant', ['error' => $e->getMessage()]);
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }

    public function createUser(int $tenantId, array $data): array
    {
        $tenant = Tenant::find($tenantId);

        if (!$tenant) {
            return ['success' => false, 'error' => 'Tenant not found'];
        }

        if (!$tenant->canAddUser()) {
            return ['success' => false, 'error' => 'User limit reached for your plan'];
        }

        try {
            $user = User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'password' => $data['password'],
                'role' => $data['role'] ?? User::ROLE_USER,
                'tenant_id' => $tenantId,
                'is_active' => $data['is_active'] ?? true,
            ]);

            Log::info('User created', [
                'user_id' => $user->id,
                'tenant_id' => $tenantId,
            ]);

            return ['success' => true, 'user' => $user];
        } catch (\Exception $e) {
            Log::error('Failed to create user', ['error' => $e->getMessage()]);
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }

    public function updateUser(int $userId, array $data): array
    {
        $user = User::find($userId);

        if (!$user) {
            return ['success' => false, 'error' => 'User not found'];
        }

        try {
            $updateData = [];
            
            if (isset($data['name'])) {
                $updateData['name'] = $data['name'];
            }
            if (isset($data['email']) && $data['email'] !== $user->email) {
                $updateData['email'] = $data['email'];
            }
            if (isset($data['password']) && $data['password']) {
                $updateData['password'] = $data['password'];
            }
            if (isset($data['role'])) {
                $updateData['role'] = $data['role'];
            }
            if (isset($data['is_active'])) {
                $updateData['is_active'] = $data['is_active'];
            }

            $user->update($updateData);

            return ['success' => true, 'user' => $user];
        } catch (\Exception $e) {
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }

    public function deleteUser(int $userId): array
    {
        $user = User::find($userId);

        if (!$user) {
            return ['success' => false, 'error' => 'User not found'];
        }

        if ($user->isSuperAdmin()) {
            return ['success' => false, 'error' => 'Cannot delete super admin'];
        }

        try {
            $user->delete();
            return ['success' => true];
        } catch (\Exception $e) {
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }

    public function getUsers(int $tenantId): array
    {
        return User::where('tenant_id', $tenantId)
            ->orderBy('name', 'asc')
            ->get()
            ->map(function ($user) {
                return [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'role' => $user->role,
                    'is_active' => $user->is_active,
                    'permissions' => $user->permissions ?? [],
                    'last_login_at' => $user->last_login_at,
                    'created_at' => $user->created_at,
                ];
            })->toArray();
    }

    public function upgradePlan(int $tenantId, int $planId): array
    {
        $tenant = Tenant::find($tenantId);
        $plan = Plan::find($planId);

        if (!$tenant || !$plan) {
            return ['success' => false, 'error' => 'Tenant or plan not found'];
        }

        if (!$plan->is_active) {
            return ['success' => false, 'error' => 'Plan is not available'];
        }

        try {
            $currentSub = $tenant->subscription;
            
            if ($currentSub && $currentSub->isActive()) {
                $currentSub->update(['status' => 'cancelled']);
            }

            $newSub = Subscription::create([
                'tenant_id' => $tenantId,
                'plan_name' => $plan->name,
                'plan_id' => $plan->id,
                'price' => $plan->price,
                'billing_cycle' => $plan->billing_cycle,
                'max_users' => $plan->max_users,
                'max_wabas' => $plan->max_wabas,
                'max_messages' => $plan->max_messages,
                'has_api_access' => $plan->has_api_access,
                'has_webhooks' => $plan->has_webhooks,
                'starts_at' => now(),
                'expires_at' => $plan->billing_cycle === 'lifetime' ? null : now()->addMonth(),
                'status' => 'active',
            ]);

            Log::info('Plan upgraded', [
                'tenant_id' => $tenantId,
                'plan' => $plan->name,
            ]);

            return ['success' => true, 'subscription' => $newSub];
        } catch (\Exception $e) {
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }

    public function cancelSubscription(int $tenantId): array
    {
        $tenant = Tenant::find($tenantId);

        if (!$tenant) {
            return ['success' => false, 'error' => 'Tenant not found'];
        }

        try {
            $subscription = $tenant->subscription;
            
            if ($subscription) {
                $subscription->update(['status' => 'cancelled']);
            }

            $tenant->update(['status' => 'cancelled']);

            return ['success' => true];
        } catch (\Exception $e) {
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }

    public function getPlans(): array
    {
        return Plan::where('is_active', true)
            ->orderBy('sort_order', 'asc')
            ->get()
            ->map(function ($plan) {
                return [
                    'id' => $plan->id,
                    'name' => $plan->name,
                    'slug' => $plan->slug,
                    'description' => $plan->description,
                    'price' => $plan->price,
                    'billing_cycle' => $plan->billing_cycle,
                    'max_users' => $plan->max_users,
                    'max_wabas' => $plan->max_wabas,
                    'max_messages' => $plan->max_messages,
                    'has_api_access' => $plan->has_api_access,
                    'has_webhooks' => $plan->has_webhooks,
                    'is_featured' => $plan->is_featured,
                ];
            })->toArray();
    }

    public function getTenantStats(int $tenantId): array
    {
        $tenant = Tenant::find($tenantId);
        
        if (!$tenant) {
            return ['success' => false, 'error' => 'Tenant not found'];
        }

        $subscription = $tenant->subscription;
        $users = $tenant->users;
        $wabas = $tenant->wabas;

        return [
            'success' => true,
            'stats' => [
                'total_users' => $users->count(),
                'max_users' => $subscription?->max_users ?? 0,
                'used_wabas' => $wabas->count(),
                'max_wabas' => $subscription?->max_wabas ?? 0,
                'subscription_status' => $subscription?->status ?? 'none',
                'plan_name' => $subscription?->plan_name ?? 'Free',
                'days_remaining' => $subscription?->getDaysRemaining() ?? -1,
                'is_active' => $tenant->isActive(),
            ],
        ];
    }
}