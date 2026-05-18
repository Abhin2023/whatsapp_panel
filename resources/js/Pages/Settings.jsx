import { useState, useEffect } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

export default function Settings() {
    const [activeTab, setActiveTab] = useState('profile');
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });
    const [user, setUser] = useState(null);

    useEffect(() => {
        fetch('/api/auth/me').then(r => r.json()).then(d => {
            if (d.success) setUser(d.user);
        });
    }, []);

    const showMessage = (type, text) => {
        setMessage({ type, text });
        setTimeout(() => setMessage({ type: '', text: '' }), 4000);
    };

    const isAdmin = user?.role === 'admin' || user?.role === 'super_admin';
    const tabs = [
        { id: 'profile', label: 'Profile' },
        ...(isAdmin ? [
            { id: 'organization', label: 'Organization' },
            { id: 'subscription', label: 'Subscription' },
            { id: 'users', label: 'Users' },
        ] : []),
        { id: 'whatsapp', label: 'WhatsApp' },
    ];

    return (
        <AuthenticatedLayout>
            <div className="max-w-4xl mx-auto">
                <h1 className="text-2xl font-bold mb-6">Settings</h1>

                <div className="flex gap-2 mb-6 border-b overflow-x-auto">
                    {tabs.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`px-4 py-2 font-medium whitespace-nowrap transition ${
                                activeTab === tab.id
                                    ? 'border-b-2 border-green-500 text-green-600'
                                    : 'text-gray-500 hover:text-gray-700'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {message.text && (
                    <div className={`mb-4 p-3 rounded ${message.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {message.text}
                    </div>
                )}

                {activeTab === 'profile' && <ProfileTab showMessage={showMessage} />}
                {activeTab === 'organization' && <OrganizationTab showMessage={showMessage} />}
                {activeTab === 'subscription' && <SubscriptionTab />}
                {activeTab === 'users' && <UsersTab />}
                {activeTab === 'whatsapp' && <WhatsAppTab showMessage={showMessage} />}
            </div>
        </AuthenticatedLayout>
    );
}

function ProfileTab({ showMessage }) {
    const [profile, setProfile] = useState({ name: '', email: '' });
    const [passwords, setPasswords] = useState({ current_password: '', new_password: '', new_password_confirmation: '' });
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        fetch('/api/auth/me').then(r => r.json()).then(d => {
            if (d.success) setProfile({ name: d.user.name, email: d.user.email });
        });
    }, []);

    const handleProfileUpdate = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const res = await fetch('/api/profile/update', {
                method: 'PUT', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(profile),
            });
            const data = await res.json();
            showMessage(data.success ? 'success' : 'error', data.success ? 'Profile updated!' : (data.error || 'Failed'));
        } catch { showMessage('error', 'Failed to update profile'); }
        setSaving(false);
    };

    const handlePasswordChange = async (e) => {
        e.preventDefault();
        if (passwords.new_password !== passwords.new_password_confirmation) {
            showMessage('error', 'Passwords do not match'); return;
        }
        setSaving(true);
        try {
            const res = await fetch('/api/profile/password', {
                method: 'PUT', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(passwords),
            });
            const data = await res.json();
            if (data.success) {
                showMessage('success', 'Password changed!');
                setPasswords({ current_password: '', new_password: '', new_password_confirmation: '' });
            } else showMessage('error', data.error || 'Failed');
        } catch { showMessage('error', 'Failed to change password'); }
        setSaving(false);
    };

    return (
        <div className="space-y-8">
            <div className="bg-white p-6 rounded-lg shadow">
                <h2 className="text-lg font-semibold mb-4">Profile Information</h2>
                <form onSubmit={handleProfileUpdate}>
                    <div className="grid gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                            <input type="text" value={profile.name} onChange={e => setProfile({...profile, name: e.target.value})}
                                className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                            <input type="email" value={profile.email} onChange={e => setProfile({...profile, email: e.target.value})}
                                className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500" />
                        </div>
                        <button type="submit" disabled={saving}
                            className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:opacity-50 w-fit">
                            {saving ? 'Saving...' : 'Save Changes'}
                        </button>
                    </div>
                </form>
            </div>
            <div className="bg-white p-6 rounded-lg shadow">
                <h2 className="text-lg font-semibold mb-4">Change Password</h2>
                <form onSubmit={handlePasswordChange}>
                    <div className="grid gap-4 max-w-md">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Current Password</label>
                            <input type="password" value={passwords.current_password}
                                onChange={e => setPasswords({...passwords, current_password: e.target.value})}
                                className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500" required />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
                            <input type="password" value={passwords.new_password}
                                onChange={e => setPasswords({...passwords, new_password: e.target.value})}
                                className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500" required />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Confirm New Password</label>
                            <input type="password" value={passwords.new_password_confirmation}
                                onChange={e => setPasswords({...passwords, new_password_confirmation: e.target.value})}
                                className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500" required />
                        </div>
                        <button type="submit" disabled={saving}
                            className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:opacity-50 w-fit">
                            {saving ? 'Changing...' : 'Change Password'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

function OrganizationTab({ showMessage }) {
    const [tenant, setTenant] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch('/api/admin/tenant').then(r => r.json()).then(d => {
            if (d.success) setTenant(d.tenant);
            setLoading(false);
        });
    }, []);

    const handleSave = async () => {
        try {
            const res = await fetch('/api/admin/tenant', {
                method: 'PUT', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: tenant.name, email: tenant.email, phone: tenant.phone, address: tenant.address }),
            });
            const data = await res.json();
            showMessage(data.success ? 'success' : 'error', data.success ? 'Organization updated!' : 'Failed to update');
        } catch { showMessage('error', 'Failed to update'); }
    };

    if (loading) return <div className="bg-white p-6 rounded-lg shadow">Loading...</div>;

    return (
        <div className="bg-white p-6 rounded-lg shadow">
            <h2 className="text-lg font-semibold mb-4">Organization Information</h2>
            <div className="grid gap-4 max-w-lg">
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Organization Name</label>
                    <input type="text" value={tenant?.name || ''} onChange={e => setTenant({...tenant, name: e.target.value})}
                        className="w-full p-2 border rounded-lg" />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                    <input type="email" value={tenant?.email || ''} onChange={e => setTenant({...tenant, email: e.target.value})}
                        className="w-full p-2 border rounded-lg" />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                    <input type="text" value={tenant?.phone || ''} onChange={e => setTenant({...tenant, phone: e.target.value})}
                        className="w-full p-2 border rounded-lg" />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                    <textarea value={tenant?.address || ''} onChange={e => setTenant({...tenant, address: e.target.value})}
                        className="w-full p-2 border rounded-lg" rows={2} />
                </div>
                <button onClick={handleSave}
                    className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 w-fit">Save Changes</button>
            </div>
        </div>
    );
}

function SubscriptionTab() {
    const [stats, setStats] = useState(null);
    const [subscription, setSubscription] = useState(null);
    const [plans, setPlans] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showUpgrade, setShowUpgrade] = useState(false);

    useEffect(() => {
        Promise.all([
            fetch('/api/admin/tenant').then(r => r.json()),
            fetch('/api/admin/tenant/stats').then(r => r.json()),
            fetch('/api/admin/plans').then(r => r.json()),
        ]).then(([tenantData, statsData, plansData]) => {
            if (tenantData.success) setSubscription(tenantData.subscription);
            if (statsData.success) setStats(statsData.stats);
            if (plansData.success) setPlans(plansData.plans);
            setLoading(false);
        });
    }, []);

    const upgradePlan = async (planId) => {
        try {
            const res = await fetch('/api/admin/upgrade', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ plan_id: planId }),
            });
            const data = await res.json();
            if (data.success) { setShowUpgrade(false); window.location.reload(); }
            else alert(data.error || 'Failed to upgrade');
        } catch { alert('Failed to upgrade'); }
    };

    if (loading) return <div className="bg-white p-6 rounded-lg shadow">Loading...</div>;

    return (
        <div className="bg-white p-6 rounded-lg shadow">
            <h2 className="text-lg font-semibold mb-4">Subscription Details</h2>
            <div className="grid grid-cols-2 gap-4 max-w-lg">
                <div>
                    <span className="text-sm text-gray-500">Current Plan</span>
                    <p className="font-bold text-lg">{stats?.plan_name || 'Free'}</p>
                </div>
                <div>
                    <span className="text-sm text-gray-500">Status</span>
                    <p><span className={`px-2 py-1 rounded text-sm ${subscription?.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                        {subscription?.status || 'Unknown'}
                    </span></p>
                </div>
                <div>
                    <span className="text-sm text-gray-500">Users</span>
                    <p>{stats?.total_users || 0} / {stats?.max_users === -1 ? '∞' : stats?.max_users || 1}</p>
                </div>
                <div>
                    <span className="text-sm text-gray-500">WhatsApp Accounts</span>
                    <p>{stats?.used_wabas || 0} / {stats?.max_wabas === -1 ? '∞' : stats?.max_wabas || 1}</p>
                </div>
                {stats?.days_remaining > 0 && (
                    <div>
                        <span className="text-sm text-gray-500">Days Remaining</span>
                        <p>{stats.days_remaining} days</p>
                    </div>
                )}
                {subscription?.expires_at && (
                    <div>
                        <span className="text-sm text-gray-500">Expires</span>
                        <p>{new Date(subscription.expires_at).toLocaleDateString()}</p>
                    </div>
                )}
            </div>
            <button onClick={() => setShowUpgrade(true)}
                className="mt-4 px-4 py-2 border rounded hover:bg-gray-50">Change Plan</button>

            {showUpgrade && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white p-6 rounded-lg w-2xl max-h-[80vh] overflow-auto">
                        <h3 className="text-lg font-bold mb-4">Select Plan</h3>
                        <div className="space-y-4">
                            {plans.map(plan => (
                                <div key={plan.id} className={`p-4 border rounded-lg ${plan.is_featured ? 'border-green-500 bg-green-50' : ''}`}>
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <h4 className="font-bold">{plan.name}</h4>
                                            <p className="text-sm text-gray-600">{plan.description}</p>
                                            <p className="text-sm mt-1">
                                                {plan.max_users === -1 ? 'Unlimited' : plan.max_users} users, {' '}
                                                {plan.max_wabas === -1 ? 'Unlimited' : plan.max_wabas} WhatsApp accounts
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-bold text-xl">${plan.price}</p>
                                            <p className="text-sm text-gray-500">/{plan.billing_cycle}</p>
                                        </div>
                                    </div>
                                    <button onClick={() => upgradePlan(plan.id)}
                                        className={`mt-3 w-full px-4 py-2 rounded ${plan.is_featured ? 'bg-green-500 text-white hover:bg-green-600' : 'border border-gray-300 hover:bg-gray-50'}`}>
                                        {plan.name === stats?.plan_name ? 'Current Plan' : 'Select'}
                                    </button>
                                </div>
                            ))}
                        </div>
                        <button onClick={() => setShowUpgrade(false)} className="mt-4 w-full px-4 py-2 border rounded">Cancel</button>
                    </div>
                </div>
            )}
        </div>
    );
}

function UsersTab() {
    const [users, setUsers] = useState([]);
    const [availablePermissions, setAvailablePermissions] = useState({});
    const [loading, setLoading] = useState(true);
    const [showInvite, setShowInvite] = useState(false);
    const [inviteForm, setInviteForm] = useState({ email: '', role: 'user', permissions: [] });

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        try {
            const res = await fetch('/api/admin/users');
            const data = await res.json();
            if (data.success) {
                setUsers(data.users || []);
                setAvailablePermissions(data.available_permissions || {});
            }
        } catch (err) { console.error(err); }
        setLoading(false);
    };

    const togglePermission = (perm) => {
        setInviteForm(prev => ({
            ...prev,
            permissions: prev.permissions.includes(perm)
                ? prev.permissions.filter(p => p !== perm)
                : [...prev.permissions, perm],
        }));
    };

    const handleInvite = async () => {
        if (!inviteForm.email || !inviteForm.role) { alert('Fill all fields'); return; }
        try {
            const res = await fetch('/api/admin/invite', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(inviteForm),
            });
            const data = await res.json();
            if (data.success) {
                setShowInvite(false);
                setInviteForm({ email: '', role: 'user', permissions: [] });
                alert(`Invitation sent! URL: ${data.invitation.invitation_url}`);
            } else alert(data.error || 'Failed to invite');
        } catch { alert('Failed to invite'); }
    };

    const toggleUserActive = async (id, currentStatus) => {
        try {
            await fetch(`/api/admin/users/${id}`, {
                method: 'PUT', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ is_active: !currentStatus }),
            });
            fetchUsers();
        } catch { alert('Failed to update'); }
    };

    const deleteUser = async (id) => {
        if (!confirm('Delete this user?')) return;
        try {
            await fetch(`/api/admin/users/${id}`, { method: 'DELETE' });
            fetchUsers();
        } catch { alert('Failed to delete'); }
    };

    if (loading) return <div className="bg-white p-6 rounded-lg shadow">Loading...</div>;

    return (
        <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold">User Management</h2>
                <button onClick={() => setShowInvite(true)}
                    className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600">Invite User</button>
            </div>

            {showInvite && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white p-6 rounded-lg w-full max-w-md">
                        <h3 className="text-lg font-bold mb-4">Invite User</h3>
                        <input type="email" placeholder="Email address" value={inviteForm.email}
                            onChange={e => setInviteForm({...inviteForm, email: e.target.value})}
                            className="w-full p-2 border rounded mb-3" />
                        <select value={inviteForm.role}
                            onChange={e => setInviteForm({...inviteForm, role: e.target.value})}
                            className="w-full p-2 border rounded mb-3">
                            <option value="user">User</option>
                            <option value="admin">Admin</option>
                        </select>
                        {inviteForm.role === 'user' && (
                            <div className="mb-3">
                                <p className="text-sm font-medium text-gray-700 mb-2">Permissions</p>
                                <div className="grid grid-cols-2 gap-2">
                                    {Object.entries(availablePermissions).map(([key, label]) => (
                                        <label key={key} className="flex items-center gap-2 text-sm">
                                            <input type="checkbox" checked={inviteForm.permissions.includes(key)}
                                                onChange={() => togglePermission(key)} />
                                            {label}
                                        </label>
                                    ))}
                                </div>
                            </div>
                        )}
                        <div className="flex gap-2">
                            <button onClick={() => setShowInvite(false)} className="flex-1 px-4 py-2 border rounded">Cancel</button>
                            <button onClick={handleInvite} className="flex-1 px-4 py-2 bg-green-500 text-white rounded">Send Invitation</button>
                        </div>
                    </div>
                </div>
            )}

            <table className="w-full">
                <thead className="bg-gray-50">
                    <tr>
                        <th className="px-4 py-3 text-left">Name</th>
                        <th className="px-4 py-3 text-left">Email</th>
                        <th className="px-4 py-3 text-left">Role</th>
                        <th className="px-4 py-3 text-left">Status</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {users.map(u => (
                        <tr key={u.id} className="border-t">
                            <td className="px-4 py-3">{u.name}</td>
                            <td className="px-4 py-3 text-sm">{u.email}</td>
                            <td className="px-4 py-3">
                                <span className={`px-2 py-1 rounded text-xs ${u.role === 'admin' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100'}`}>{u.role}</span>
                            </td>
                            <td className="px-4 py-3">
                                <button onClick={() => toggleUserActive(u.id, u.is_active)}
                                    className={`px-2 py-1 rounded text-xs ${u.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                    {u.is_active ? 'Active' : 'Inactive'}
                                </button>
                            </td>
                            <td className="px-4 py-3 text-right">
                                <button onClick={() => deleteUser(u.id)} className="text-red-500 hover:underline text-sm">Delete</button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function WhatsAppTab({ showMessage }) {
    const [loading, setLoading] = useState(false);
    const [wabas, setWabas] = useState([]);
    const [showManualForm, setShowManualForm] = useState(false);
    const [manualForm, setManualForm] = useState({
        access_token: '', phone_number_id: '', business_id: '', waba_id: '',
        app_id: '', app_secret: '', display_phone_number: '', verified_name: '',
    });
    const [testResult, setTestResult] = useState(null);
    const [testLoading, setTestLoading] = useState(false);

    useEffect(() => { fetchWabas(); }, []);

    const fetchWabas = async () => {
        try {
            const res = await fetch('/api/whatsapp/wabas');
            const data = await res.json();
            if (data.success) setWabas(data.wabas || []);
        } catch (err) { console.error(err); }
    };

    const handleEmbeddedSignup = async () => {
        setLoading(true);
        try {
            const urlRes = await fetch('/api/whatsapp/embedded-signup/url');
            const urlData = await urlRes.json();
            if (!urlData.success) { alert('Failed to get onboarding URL'); setLoading(false); return; }

            const popup = window.open(urlData.url, 'WhatsApp Embedded Signup',
                `width=600,height=700,left=${window.screenX + (window.outerWidth - 600) / 2},top=${window.screenY + (window.outerHeight - 700) / 2}`);

            const checkPopup = setInterval(() => {
                if (popup.closed) { clearInterval(checkPopup); setLoading(false); fetchWabas(); }
            }, 1000);
        } catch { alert('Failed to connect'); setLoading(false); }
    };

    const handleTestConnection = async () => {
        setTestLoading(true);
        setTestResult(null);
        try {
            const res = await fetch('/api/whatsapp/manual-connect/test', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ access_token: manualForm.access_token, waba_id: manualForm.waba_id }),
            });
            const data = await res.json();
            setTestResult(data);
        } catch { setTestResult({ success: false, error: 'Test failed' }); }
        setTestLoading(false);
    };

    const handleManualConnect = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/whatsapp/manual-connect', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(manualForm),
            });
            const data = await res.json();
            if (data.success) {
                showMessage('success', `WhatsApp connected! Webhook URL: ${data.waba.webhook_url}`);
                setShowManualForm(false);
                setManualForm({ access_token: '', phone_number_id: '', business_id: '', waba_id: '', app_id: '', app_secret: '', display_phone_number: '', verified_name: '' });
                fetchWabas();
            } else showMessage('error', data.error || 'Failed to connect');
        } catch { showMessage('error', 'Failed to connect'); }
        setLoading(false);
    };

    return (
        <div className="space-y-6">
            <div className="bg-white p-6 rounded-lg shadow">
                <h2 className="text-lg font-semibold mb-4">WhatsApp Business Account</h2>
                <p className="text-gray-600 mb-4">Connect your WhatsApp Business Account to start messaging customers.</p>

                {!showManualForm ? (
                    <div className="flex gap-4">
                        <button onClick={handleEmbeddedSignup} disabled={loading}
                            className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:opacity-50">
                            {loading ? 'Connecting...' : 'Connect via Meta (Embedded Signup)'}
                        </button>
                        <button onClick={() => setShowManualForm(true)}
                            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                            Connect Manually
                        </button>
                    </div>
                ) : (
                    <div className="border p-4 rounded-lg bg-gray-50">
                        <h3 className="font-semibold mb-3">Manual Connection</h3>
                        <div className="grid grid-cols-2 gap-3 max-w-2xl">
                            <div className="col-span-2">
                                <label className="block text-xs font-medium text-gray-600 mb-1">Access Token *</label>
                                <input type="password" value={manualForm.access_token}
                                    onChange={e => setManualForm({...manualForm, access_token: e.target.value})}
                                    className="w-full p-2 border rounded text-sm" />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">Phone Number ID *</label>
                                <input type="text" value={manualForm.phone_number_id}
                                    onChange={e => setManualForm({...manualForm, phone_number_id: e.target.value})}
                                    className="w-full p-2 border rounded text-sm" />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">WABA ID *</label>
                                <input type="text" value={manualForm.waba_id}
                                    onChange={e => setManualForm({...manualForm, waba_id: e.target.value})}
                                    className="w-full p-2 border rounded text-sm" />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">Business ID *</label>
                                <input type="text" value={manualForm.business_id}
                                    onChange={e => setManualForm({...manualForm, business_id: e.target.value})}
                                    className="w-full p-2 border rounded text-sm" />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">App ID</label>
                                <input type="text" value={manualForm.app_id}
                                    onChange={e => setManualForm({...manualForm, app_id: e.target.value})}
                                    className="w-full p-2 border rounded text-sm" />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">Display Phone</label>
                                <input type="text" value={manualForm.display_phone_number}
                                    onChange={e => setManualForm({...manualForm, display_phone_number: e.target.value})}
                                    className="w-full p-2 border rounded text-sm" />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">Verified Name</label>
                                <input type="text" value={manualForm.verified_name}
                                    onChange={e => setManualForm({...manualForm, verified_name: e.target.value})}
                                    className="w-full p-2 border rounded text-sm" />
                            </div>
                            <div className="col-span-2">
                                <label className="block text-xs font-medium text-gray-600 mb-1">App Secret</label>
                                <input type="password" value={manualForm.app_secret}
                                    onChange={e => setManualForm({...manualForm, app_secret: e.target.value})}
                                    className="w-full p-2 border rounded text-sm" />
                            </div>
                        </div>

                        {testResult && (
                            <div className={`mt-3 p-3 rounded text-sm ${testResult.success ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                {testResult.success ? '✓ Connection valid! WABA: ' + testResult.waba_name : '✗ ' + (testResult.error || 'Invalid credentials')}
                            </div>
                        )}

                        <div className="flex gap-2 mt-4">
                            <button onClick={handleTestConnection} disabled={testLoading || !manualForm.access_token || !manualForm.waba_id}
                                className="px-4 py-2 border rounded text-sm hover:bg-gray-100 disabled:opacity-50">
                                {testLoading ? 'Testing...' : 'Test Connection'}
                            </button>
                            <button onClick={handleManualConnect} disabled={loading || !manualForm.access_token || !manualForm.phone_number_id || !manualForm.waba_id || !manualForm.business_id}
                                className="px-4 py-2 bg-blue-500 text-white rounded text-sm hover:bg-blue-600 disabled:opacity-50">
                                {loading ? 'Connecting...' : 'Connect'}
                            </button>
                            <button onClick={() => setShowManualForm(false)}
                                className="px-4 py-2 border rounded text-sm hover:bg-gray-100">Cancel</button>
                        </div>
                    </div>
                )}

                {wabas.length > 0 && (
                    <div className="mt-6">
                        <h3 className="font-medium mb-3">Connected Accounts</h3>
                        <div className="space-y-3">
                            {wabas.map((waba) => (
                                <div key={waba.id} className="border p-4 rounded-lg">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <p className="font-medium">{waba.name}</p>
                                            <p className="text-sm text-gray-500">ID: {waba.waba_id}</p>
                                            {waba.connection_type && (
                                                <p className="text-xs text-gray-400">Type: {waba.connection_type}</p>
                                            )}
                                            {waba.webhook_url && (
                                                <div className="mt-2">
                                                    <p className="text-xs text-gray-500">Webhook URL:</p>
                                                    <code className="text-xs bg-gray-100 px-2 py-1 rounded break-all">{waba.webhook_url}</code>
                                                    <button onClick={() => { navigator.clipboard.writeText(waba.webhook_url); showMessage('success', 'Copied!'); }}
                                                        className="ml-2 text-xs text-blue-600 hover:underline">Copy</button>
                                                </div>
                                            )}
                                        </div>
                                        <span className={`px-2 py-1 rounded text-sm ${waba.is_token_expired ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'}`}>
                                            {waba.is_token_expired ? 'Token Expired' : 'Active'}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
