<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Facades\Gate;
use Laravel\Sanctum\HasApiTokens;

#[Fillable(['name', 'email', 'password', 'role', 'tenant_id', 'is_active'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    use HasFactory, Notifiable, HasApiTokens;

    const ROLE_SUPER_ADMIN = 'super_admin';
    const ROLE_ADMIN = 'admin';
    const ROLE_USER = 'user';

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_active' => 'boolean',
            'permissions' => 'array',
            'last_login_at' => 'datetime',
        ];
    }

    protected $attributes = [
        'role' => 'user',
        'is_active' => true,
        'permissions' => '[]',
    ];

    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class, 'tenant_id');
    }

    public function wabas(): HasMany
    {
        return $this->hasMany(WhatsappBusinessAccount::class, 'user_id');
    }

    public function subscription(): HasMany
    {
        return $this->hasMany(Subscription::class, 'tenant_id');
    }

    public function isSuperAdmin(): bool
    {
        return $this->role === self::ROLE_SUPER_ADMIN;
    }

    public function isAdmin(): bool
    {
        return in_array($this->role, [self::ROLE_SUPER_ADMIN, self::ROLE_ADMIN]);
    }

    public function isActive(): bool
    {
        return $this->is_active && (!$this->tenant || $this->tenant->isActive());
    }

    public function canAccess(string $ability): bool
    {
        if ($this->isSuperAdmin()) {
            return true;
        }

        return \Illuminate\Support\Facades\Gate::for($this)->allows($ability);
    }

    public function cannotAccess(string $ability): bool
    {
        return !$this->canAccess($ability);
    }

    public function authorizeAccess(string $ability): void
    {
        if ($this->cannotAccess($ability)) {
            abort(403);
        }
    }

    public function scopeForTenant($query)
    {
        if ($this->isSuperAdmin()) {
            return $query;
        }

        return $query->where('tenant_id', $this->tenant_id);
    }

    public function recordLogin(): void
    {
        $this->update(['last_login_at' => now()]);
    }

    public function addTenant(Tenant $tenant): void
    {
        $this->update([
            'tenant_id' => $tenant->id,
            'role' => self::ROLE_ADMIN,
        ]);
    }

    public function hasPermission(string $permission): bool
    {
        if ($this->isSuperAdmin() || $this->isAdmin()) {
            return true;
        }
        $perms = $this->permissions ?? [];
        return in_array($permission, $perms);
    }

    public function setPermissions(array $permissions): void
    {
        $this->update(['permissions' => $permissions]);
    }

    public static function getAvailablePermissions(): array
    {
        return [
            'can_chat' => 'Access Chat',
            'can_send_messages' => 'Send Messages',
            'can_manage_contacts' => 'Manage Contacts',
            'can_manage_templates' => 'Manage Templates',
            'can_manage_users' => 'Manage Users',
            'can_view_analytics' => 'View Analytics',
            'can_manage_settings' => 'Manage Settings',
        ];
    }

    public static function getRoles(): array
    {
        return [
            self::ROLE_SUPER_ADMIN => 'Super Admin',
            self::ROLE_ADMIN => 'Admin',
            self::ROLE_USER => 'User',
        ];
    }
}