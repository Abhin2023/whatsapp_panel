<?php

namespace App\Http\Controllers;

use App\Http\Services\TenantService;
use App\Models\Tenant;
use App\Models\User;
use App\Models\Plan;
use App\Models\Invitation;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;

class AdminController extends Controller
{
    private TenantService $tenantService;

    public function __construct()
    {
        $this->tenantService = new TenantService();
    }

    public function getCurrentUser()
    {
        $user = Auth::user();
        
        return response()->json([
            'success' => true,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'is_active' => $user->is_active,
                'tenant_id' => $user->tenant_id,
            ],
            'plans' => $this->tenantService->getPlans(),
        ]);
    }

    public function getTenantStats()
    {
        $user = Auth::user();
        
        if (!$user->tenant_id) {
            return response()->json(['success' => false, 'error' => 'No tenant'], 404);
        }

        $result = $this->tenantService->getTenantStats($user->tenant_id);
        
        return response()->json($result);
    }

    public function getTenantInfo()
    {
        $user = Auth::user();
        
        if (!$user->tenant_id) {
            return response()->json(['success' => false, 'error' => 'No tenant'], 404);
        }

        $tenant = Tenant::with('subscription')->find($user->tenant_id);
        
        if (!$tenant) {
            return response()->json(['success' => false, 'error' => 'Tenant not found'], 404);
        }

        return response()->json([
            'success' => true,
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
            'subscription' => $tenant->subscription,
        ]);
    }

    public function updateTenant(Request $request)
    {
        $user = Auth::user();
        
        if (!$user->tenant_id) {
            return response()->json(['success' => false, 'error' => 'No tenant'], 404);
        }

        $tenant = Tenant::find($user->tenant_id);
        
        if (!$tenant) {
            return response()->json(['success' => false, 'error' => 'Tenant not found'], 404);
        }

        $tenant->update($request->only(['name', 'email', 'phone', 'address']));
        
        return response()->json(['success' => true, 'tenant' => $tenant]);
    }

    public function getUsers()
    {
        $user = Auth::user();
        
        if (!$user->tenant_id) {
            return response()->json(['success' => false, 'error' => 'No tenant'], 404);
        }

        $users = $this->tenantService->getUsers($user->tenant_id);
        $permissions = User::getAvailablePermissions();
        
        return response()->json([
            'success' => true,
            'users' => $users,
            'available_permissions' => $permissions,
        ]);
    }

    public function createUser(Request $request)
    {
        $user = Auth::user();
        
        if (!$user->tenant_id) {
            return response()->json(['success' => false, 'error' => 'No tenant'], 404);
        }

        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:users,email',
            'password' => 'required|string|min:8',
            'role' => 'nullable|in:admin,user',
            'is_active' => 'nullable|boolean',
        ]);

        $result = $this->tenantService->createUser($user->tenant_id, $request->all());
        
        return response()->json($result, $result['success'] ? 201 : 400);
    }

    public function updateUser(Request $request, int $userId)
    {
        $request->validate([
            'name' => 'nullable|string|max:255',
            'email' => 'nullable|email',
            'password' => 'nullable|string|min:8',
            'role' => 'nullable|in:admin,user',
            'is_active' => 'nullable|boolean',
        ]);

        $result = $this->tenantService->updateUser($userId, $request->all());
        
        return response()->json($result, $result['success'] ? 200 : 400);
    }

    public function deleteUser(int $userId)
    {
        $result = $this->tenantService->deleteUser($userId);
        
        return response()->json($result, $result['success'] ? 200 : 400);
    }

    public function getPlans()
    {
        $plans = $this->tenantService->getPlans();
        
        return response()->json([
            'success' => true,
            'plans' => $plans,
        ]);
    }

    public function upgradePlan(Request $request)
    {
        $user = Auth::user();
        
        if (!$user->tenant_id) {
            return response()->json(['success' => false, 'error' => 'No tenant'], 404);
        }

        $request->validate([
            'plan_id' => 'required|integer|exists:plans,id',
        ]);

        $result = $this->tenantService->upgradePlan($user->tenant_id, $request->plan_id);
        
        return response()->json($result, $result['success'] ? 200 : 400);
    }

    public function cancelSubscription()
    {
        $user = Auth::user();
        
        if (!$user->tenant_id) {
            return response()->json(['success' => false, 'error' => 'No tenant'], 404);
        }

        $result = $this->tenantService->cancelSubscription($user->tenant_id);
        
        return response()->json($result, $result['success'] ? 200 : 400);
    }

    public function getPermissions()
    {
        return response()->json([
            'success' => true,
            'permissions' => User::getAvailablePermissions(),
        ]);
    }

    public function updateUserPermissions(Request $request, int $userId)
    {
        $user = User::find($userId);
        if (!$user) {
            return response()->json(['success' => false, 'error' => 'User not found'], 404);
        }

        $request->validate([
            'permissions' => 'array',
            'permissions.*' => 'string',
        ]);

        $user->setPermissions($request->permissions ?? []);

        return response()->json(['success' => true, 'user' => $user->fresh()]);
    }

    public function inviteUser(Request $request)
    {
        $authUser = Auth::user();
        if (!$authUser->tenant_id) {
            return response()->json(['success' => false, 'error' => 'No tenant'], 404);
        }

        $request->validate([
            'email' => 'required|email',
            'role' => 'required|in:admin,user',
            'permissions' => 'nullable|array',
        ]);

        $existingUser = User::where('email', $request->email)->first();
        if ($existingUser) {
            return response()->json(['success' => false, 'error' => 'User with this email already exists'], 400);
        }

        $existingInvite = Invitation::where('email', $request->email)
            ->where('status', 'pending')
            ->where('expires_at', '>', now())
            ->first();
        if ($existingInvite) {
            return response()->json(['success' => false, 'error' => 'An active invitation already exists for this email'], 400);
        }

        try {
            $invitation = Invitation::create([
                'tenant_id' => $authUser->tenant_id,
                'invited_by' => $authUser->id,
                'email' => $request->email,
                'token' => Str::random(64),
                'role' => $request->role,
                'permissions' => $request->permissions ?? [],
                'expires_at' => now()->addDays(7),
                'status' => 'pending',
            ]);

            return response()->json([
                'success' => true,
                'invitation' => [
                    'id' => $invitation->id,
                    'email' => $invitation->email,
                    'role' => $invitation->role,
                    'permissions' => $invitation->permissions,
                    'status' => $invitation->status,
                    'expires_at' => $invitation->expires_at,
                    'invitation_url' => url('/accept-invitation/' . $invitation->token),
                ],
            ], 201);
        } catch (\Exception $e) {
            return response()->json(['success' => false, 'error' => $e->getMessage()], 400);
        }
    }

    public function getInvitations()
    {
        $user = Auth::user();
        if (!$user->tenant_id) {
            return response()->json(['success' => false, 'error' => 'No tenant'], 404);
        }

        $invitations = Invitation::where('tenant_id', $user->tenant_id)
            ->with('invitedBy')
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(fn($inv) => [
                'id' => $inv->id,
                'email' => $inv->email,
                'role' => $inv->role,
                'permissions' => $inv->permissions,
                'status' => $inv->status,
                'invited_by_name' => $inv->invitedBy?->name,
                'expires_at' => $inv->expires_at,
                'created_at' => $inv->created_at,
            ]);

        return response()->json(['success' => true, 'invitations' => $invitations]);
    }

    public function resendInvitation(int $id)
    {
        $invitation = Invitation::find($id);
        if (!$invitation) {
            return response()->json(['success' => false, 'error' => 'Invitation not found'], 404);
        }

        $invitation->update([
            'token' => Str::random(64),
            'expires_at' => now()->addDays(7),
            'status' => 'pending',
        ]);

        return response()->json([
            'success' => true,
            'invitation' => [
                'id' => $invitation->id,
                'invitation_url' => url('/accept-invitation/' . $invitation->token),
            ],
        ]);
    }

    public function cancelInvitation(int $id)
    {
        $invitation = Invitation::find($id);
        if (!$invitation) {
            return response()->json(['success' => false, 'error' => 'Invitation not found'], 404);
        }

        $invitation->update(['status' => 'expired']);
        return response()->json(['success' => true]);
    }

    public function acceptInvitation(Request $request, string $token)
    {
        $invitation = Invitation::where('token', $token)->first();

        if (!$invitation || $invitation->status !== 'pending') {
            return inertia('Auth/AcceptInvitation', [
                'error' => 'This invitation is invalid or has already been used.',
            ]);
        }

        if ($invitation->isExpired()) {
            $invitation->update(['status' => 'expired']);
            return inertia('Auth/AcceptInvitation', [
                'error' => 'This invitation has expired.',
            ]);
        }

        return inertia('Auth/AcceptInvitation', [
            'token' => $token,
            'email' => $invitation->email,
        ]);
    }

    public function completeInvitation(Request $request)
    {
        $request->validate([
            'token' => 'required|string',
            'name' => 'required|string|max:255',
            'password' => 'required|string|min:8|confirmed',
        ]);

        $invitation = Invitation::where('token', $request->token)
            ->where('status', 'pending')
            ->first();

        if (!$invitation) {
            return response()->json(['success' => false, 'error' => 'Invalid invitation'], 404);
        }

        if ($invitation->isExpired()) {
            $invitation->update(['status' => 'expired']);
            return response()->json(['success' => false, 'error' => 'Invitation has expired'], 400);
        }

        $existingUser = User::where('email', $invitation->email)->first();
        if ($existingUser) {
            $invitation->update(['status' => 'expired']);
            return response()->json(['success' => false, 'error' => 'User already exists'], 400);
        }

        try {
            $user = User::create([
                'name' => $request->name,
                'email' => $invitation->email,
                'password' => $request->password,
                'role' => $invitation->role,
                'tenant_id' => $invitation->tenant_id,
                'permissions' => $invitation->permissions ?? [],
                'is_active' => true,
            ]);

            $invitation->update(['status' => 'accepted']);

            Auth::login($user);

            return response()->json([
                'success' => true,
                'user' => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'role' => $user->role,
                    'tenant_id' => $user->tenant_id,
                ],
            ]);
        } catch (\Exception $e) {
            return response()->json(['success' => false, 'error' => $e->getMessage()], 400);
        }
    }

    public function registerTenant(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:tenants,email|unique:users,email',
            'admin_name' => 'required|string|max:255',
            'password' => 'required|string|min:8',
            'phone' => 'nullable|string',
        ]);

        $result = $this->tenantService->createTenant($request->all());
        
        return response()->json($result, $result['success'] ? 201 : 400);
    }

    public function getAllTenants(Request $request)
    {
        $user = Auth::user();
        
        if (!$user->isSuperAdmin()) {
            return response()->json(['success' => false, 'error' => 'Unauthorized'], 403);
        }

        $query = Tenant::with('subscription', 'users');
        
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
        $user = Auth::user();
        
        if (!$user->isSuperAdmin()) {
            return response()->json(['success' => false, 'error' => 'Unauthorized'], 403);
        }

        $tenant = Tenant::with('subscription.plan', 'users')->find($id);
        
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
        $user = Auth::user();
        
        if (!$user->isSuperAdmin()) {
            return response()->json(['success' => false, 'error' => 'Unauthorized'], 403);
        }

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
}