<?php

namespace App\Http\Controllers;

use App\Http\Services\SuperAdminService;
use App\Models\Tenant;
use Illuminate\Http\Request;

class SuperAdminController extends Controller
{
    private SuperAdminService $superAdminService;

    public function __construct()
    {
        $this->superAdminService = new SuperAdminService();
    }

    public function dashboard()
    {
        return inertia('SuperAdmin/Dashboard');
    }

    public function plansPage()
    {
        return inertia('SuperAdmin/Plans');
    }

    public function tenantsPage()
    {
        return inertia('SuperAdmin/Tenants');
    }

    public function tenantDetailPage(int $id)
    {
        $tenant = Tenant::with('subscription', 'users')->findOrFail($id);
        return inertia('SuperAdmin/TenantDetail', [
            'tenant' => [
                'id' => $tenant->id,
                'name' => $tenant->name,
                'slug' => $tenant->slug,
                'email' => $tenant->email,
                'phone' => $tenant->phone,
                'address' => $tenant->address,
                'status' => $tenant->status,
                'created_at' => $tenant->created_at,
            ],
        ]);
    }

    public function getStats()
    {
        return response()->json($this->superAdminService->getDashboardStats());
    }

    public function getPlans()
    {
        return response()->json([
            'success' => true,
            'plans' => $this->superAdminService->getPlans(),
        ]);
    }

    public function createPlan(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'price' => 'required|numeric|min:0',
            'billing_cycle' => 'required|in:monthly,yearly,lifetime',
            'max_users' => 'required|integer',
            'max_wabas' => 'required|integer',
            'max_messages' => 'required|integer',
            'max_contacts' => 'required|integer',
            'has_api_access' => 'boolean',
            'has_webhooks' => 'boolean',
            'has_multiple_wabas' => 'boolean',
            'is_active' => 'boolean',
            'is_featured' => 'boolean',
            'sort_order' => 'integer',
        ]);

        $result = $this->superAdminService->createPlan($request->all());
        return response()->json($result, $result['success'] ? 201 : 400);
    }

    public function updatePlan(Request $request, int $id)
    {
        $request->validate([
            'name' => 'string|max:255',
            'description' => 'nullable|string',
            'price' => 'numeric|min:0',
            'billing_cycle' => 'in:monthly,yearly,lifetime',
            'max_users' => 'integer',
            'max_wabas' => 'integer',
            'max_messages' => 'integer',
            'max_contacts' => 'integer',
            'has_api_access' => 'boolean',
            'has_webhooks' => 'boolean',
            'has_multiple_wabas' => 'boolean',
            'is_active' => 'boolean',
            'is_featured' => 'boolean',
            'sort_order' => 'integer',
        ]);

        $result = $this->superAdminService->updatePlan($id, $request->all());
        return response()->json($result, $result['success'] ? 200 : 400);
    }

    public function deletePlan(int $id)
    {
        $result = $this->superAdminService->deletePlan($id);
        return response()->json($result, $result['success'] ? 200 : 400);
    }

    public function getTenants(Request $request)
    {
        $query = Tenant::with('subscription')
            ->withCount('users');

        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        if ($request->has('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        $tenants = $query->orderBy('created_at', 'desc')->paginate(20);

        return response()->json([
            'success' => true,
            'tenants' => $tenants,
        ]);
    }

    public function getTenantById(int $id)
    {
        $tenant = Tenant::with('subscription', 'users')->find($id);

        if (!$tenant) {
            return response()->json(['success' => false, 'error' => 'Tenant not found'], 404);
        }

        return response()->json([
            'success' => true,
            'tenant' => $tenant,
        ]);
    }

    public function updateTenantStatus(Request $request, int $id)
    {
        $request->validate([
            'status' => 'required|in:active,suspended,cancelled',
        ]);

        $tenant = Tenant::find($id);
        if (!$tenant) {
            return response()->json(['success' => false, 'error' => 'Tenant not found'], 404);
        }

        $tenant->update(['status' => $request->status]);
        return response()->json(['success' => true, 'tenant' => $tenant]);
    }

    public function extendSubscription(Request $request, int $tenantId)
    {
        $request->validate([
            'expires_at' => 'required|date|after:today',
        ]);

        $result = $this->superAdminService->extendSubscription($tenantId, $request->expires_at);
        return response()->json($result, $result['success'] ? 200 : 400);
    }

    public function changeTenantPlan(Request $request, int $tenantId)
    {
        $request->validate([
            'plan_id' => 'required|integer|exists:plans,id',
        ]);

        $result = $this->superAdminService->changeTenantPlan($tenantId, $request->plan_id);
        return response()->json($result, $result['success'] ? 200 : 400);
    }
}
