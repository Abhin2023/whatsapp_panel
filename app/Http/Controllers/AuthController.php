<?php

namespace App\Http\Controllers;

use App\Http\Services\TenantService;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    private TenantService $tenantService;

    public function __construct()
    {
        $this->tenantService = new TenantService();
    }

    public function login(Request $request)
    {
        $request->validate([
            'email' => 'required|email',
            'password' => 'required',
        ]);

        $user = User::where('email', $request->email)->first();

        if (!$user || !Auth::attempt($request->only('email', 'password'), $request->filled('remember'))) {
            throw ValidationException::withMessages([
                'email' => ['The provided credentials are incorrect.'],
            ]);
        }

        if (!$user->is_active) {
            Auth::logout();
            throw ValidationException::withMessages([
                'email' => ['Your account has been deactivated.'],
            ]);
        }

        if ($user->tenant) {
            if (!$user->tenant->isActive()) {
                Auth::logout();
                throw ValidationException::withMessages([
                    'email' => ['Your organization account has been suspended.'],
                ]);
            }
            $subscription = $user->tenant->subscription;
            if ($subscription && $subscription->isExpired()) {
                Auth::logout();
                throw ValidationException::withMessages([
                    'email' => ['Your subscription has expired. Please contact your administrator.'],
                ]);
            }
        }

        $user->recordLogin();

        $request->session()->regenerate();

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
    }

    public function logout(Request $request)
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(['success' => true]);
    }

    public function register(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:users,email',
            'password' => 'required|string|min:8|confirmed',
            'tenant_name' => 'required|string|max:255',
        ]);

        $tenantData = [
            'name' => $request->tenant_name,
            'email' => $request->email,
            'admin_name' => $request->name,
            'password' => $request->password,
        ];

        $result = $this->tenantService->createTenant($tenantData);

        if (!$result['success']) {
            return response()->json([
                'success' => false,
                'error' => $result['error'] ?? 'Failed to create account',
            ], 400);
        }

        $user = $result['user'];
        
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
    }

    public function me()
    {
        $user = Auth::user();
        
        if (!$user) {
            return response()->json(['success' => false, 'error' => 'Not authenticated'], 401);
        }

        $response = [
            'success' => true,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'tenant_id' => $user->tenant_id,
                'is_active' => $user->is_active,
            ],
        ];

        if ($user->tenant) {
            $response['tenant'] = [
                'id' => $user->tenant->id,
                'name' => $user->tenant->name,
                'status' => $user->tenant->status,
            ];
            
            if ($user->tenant->subscription) {
                $response['subscription'] = [
                    'plan_name' => $user->tenant->subscription->plan_name,
                    'status' => $user->tenant->subscription->status,
                ];
            }
        }

        return response()->json($response);
    }
}