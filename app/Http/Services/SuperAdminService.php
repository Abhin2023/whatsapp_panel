<?php

namespace App\Http\Services;

use App\Models\Tenant;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class SuperAdminService
{
    public function getDashboardStats(): array
    {
        $totalTenants = Tenant::count();
        $activeTenants = Tenant::where('status', 'active')->count();
        $totalUsers = User::where('role', '!=', 'super_admin')->count();
        $totalPlans = Plan::count();
        $activeSubscriptions = Subscription::where('status', 'active')->count();
        $totalRevenue = Subscription::where('status', 'active')->sum('price');
        $recentTenants = Tenant::with('subscription')
            ->latest()
            ->take(5)
            ->get()
            ->map(fn($t) => [
                'id' => $t->id,
                'name' => $t->name,
                'email' => $t->email,
                'status' => $t->status,
                'plan_name' => $t->subscription?->plan_name ?? 'N/A',
                'created_at' => $t->created_at,
            ]);

        return [
            'success' => true,
            'stats' => [
                'total_tenants' => $totalTenants,
                'active_tenants' => $activeTenants,
                'total_users' => $totalUsers,
                'total_plans' => $totalPlans,
                'active_subscriptions' => $activeSubscriptions,
                'total_revenue' => $totalRevenue,
                'recent_tenants' => $recentTenants,
            ],
        ];
    }

    public function getPlans(): array
    {
        return Plan::orderBy('sort_order', 'asc')
            ->get()
            ->map(fn($plan) => [
                'id' => $plan->id,
                'name' => $plan->name,
                'slug' => $plan->slug,
                'description' => $plan->description,
                'price' => $plan->price,
                'billing_cycle' => $plan->billing_cycle,
                'max_users' => $plan->max_users,
                'max_wabas' => $plan->max_wabas,
                'max_messages' => $plan->max_messages,
                'max_contacts' => $plan->max_contacts,
                'has_api_access' => $plan->has_api_access,
                'has_webhooks' => $plan->has_webhooks,
                'has_multiple_wabas' => $plan->has_multiple_wabas,
                'is_active' => $plan->is_active,
                'is_featured' => $plan->is_featured,
                'sort_order' => $plan->sort_order,
            ])->toArray();
    }

    public function createPlan(array $data): array
    {
        try {
            $plan = Plan::create([
                'name' => $data['name'],
                'slug' => \Illuminate\Support\Str::slug($data['name']),
                'description' => $data['description'] ?? null,
                'price' => $data['price'] ?? 0,
                'billing_cycle' => $data['billing_cycle'] ?? 'monthly',
                'max_users' => $data['max_users'] ?? 1,
                'max_wabas' => $data['max_wabas'] ?? 1,
                'max_messages' => $data['max_messages'] ?? 1000,
                'max_contacts' => $data['max_contacts'] ?? 100,
                'has_api_access' => $data['has_api_access'] ?? false,
                'has_webhooks' => $data['has_webhooks'] ?? false,
                'has_multiple_wabas' => $data['has_multiple_wabas'] ?? false,
                'is_active' => $data['is_active'] ?? true,
                'is_featured' => $data['is_featured'] ?? false,
                'sort_order' => $data['sort_order'] ?? 0,
            ]);
            return ['success' => true, 'plan' => $plan];
        } catch (\Exception $e) {
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }

    public function updatePlan(int $id, array $data): array
    {
        $plan = Plan::find($id);
        if (!$plan) {
            return ['success' => false, 'error' => 'Plan not found'];
        }
        try {
            $plan->update($data);
            return ['success' => true, 'plan' => $plan->fresh()];
        } catch (\Exception $e) {
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }

    public function deletePlan(int $id): array
    {
        $plan = Plan::find($id);
        if (!$plan) {
            return ['success' => false, 'error' => 'Plan not found'];
        }
        if ($plan->subscriptions()->where('status', 'active')->exists()) {
            return ['success' => false, 'error' => 'Cannot delete plan with active subscriptions'];
        }
        try {
            $plan->delete();
            return ['success' => true];
        } catch (\Exception $e) {
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }

    public function extendSubscription(int $tenantId, string $newExpiryDate): array
    {
        $tenant = Tenant::with('subscription')->find($tenantId);
        if (!$tenant) {
            return ['success' => false, 'error' => 'Tenant not found'];
        }

        $subscription = $tenant->subscription;
        if (!$subscription) {
            return ['success' => false, 'error' => 'No active subscription'];
        }

        try {
            $subscription->update([
                'expires_at' => $newExpiryDate,
                'status' => 'active',
            ]);
            if ($tenant->status !== 'active') {
                $tenant->update(['status' => 'active']);
            }
            return ['success' => true, 'subscription' => $subscription->fresh()];
        } catch (\Exception $e) {
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }

    public function changeTenantPlan(int $tenantId, int $planId): array
    {
        $tenant = Tenant::find($tenantId);
        $plan = Plan::find($planId);

        if (!$tenant || !$plan) {
            return ['success' => false, 'error' => 'Tenant or plan not found'];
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

            return ['success' => true, 'subscription' => $newSub];
        } catch (\Exception $e) {
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }
}
