import React, { useState, useEffect } from 'react';

const Settings = ({ auth }) => {
    const [tenant, setTenant] = useState(null);
    const [subscription, setSubscription] = useState(null);
    const [stats, setStats] = useState(null);
    const [plans, setPlans] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showEmbedSignup, setShowEmbedSignup] = useState(false);
    const [showUpgrade, setShowUpgrade] = useState(false);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const [tenantRes, statsRes, plansRes] = await Promise.all([
                fetch('/api/admin/tenant'),
                fetch('/api/admin/tenant/stats'),
                fetch('/api/admin/plans'),
            ]);

            const tenantData = await tenantRes.json();
            const statsData = await statsRes.json();
            const plansData = await plansRes.json();

            if (tenantData.success) {
                setTenant(tenantData.tenant);
                setSubscription(tenantData.subscription);
            }
            if (statsData.success) {
                setStats(statsData.stats);
            }
            if (plansData.success) {
                setPlans(plansData.plans);
            }
        } catch (err) {
            console.error('Failed to load data:', err);
        }
        setLoading(false);
    };

    const handleConnectWhatsApp = async () => {
        setLoading(true);
        try {
            const urlResponse = await fetch('/whatsapp/embedded-signup/url');
            const urlData = await urlResponse.json();

            if (!urlData.success) {
                alert('Failed to get onboarding URL');
                setLoading(false);
                return;
            }

            const width = 600;
            const height = 700;
            const left = window.screenX + (window.outerWidth - width) / 2;
            const top = window.screenY + (window.outerHeight - height) / 2;

            const popup = window.open(
                urlData.url,
                'WhatsApp Embedded Signup',
                `width=${width},height=${height},left=${left},top=${top}`
            );

            const checkPopup = setInterval(() => {
                if (popup.closed) {
                    clearInterval(checkPopup);
                    setLoading(false);
                    loadData();
                }
            }, 500);
        } catch (err) {
            alert('Failed to connect WhatsApp');
            setLoading(false);
        }
    };

    const upgradePlan = async (planId) => {
        try {
            const response = await fetch('/api/admin/upgrade', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ plan_id: planId }),
            });
            const data = await response.json();
            if (data.success) {
                setShowUpgrade(false);
                loadData();
            } else {
                alert(data.error || 'Failed to upgrade plan');
            }
        } catch (err) {
            alert('Failed to upgrade plan');
        }
    };

    const updateTenant = async () => {
        try {
            const response = await fetch('/api/admin/tenant', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: tenant.name,
                    email: tenant.email,
                    phone: tenant.phone,
                    address: tenant.address,
                }),
            });
            const data = await response.json();
            if (data.success) {
                alert('Settings saved!');
            }
        } catch (err) {
            alert('Failed to save settings');
        }
    };

    if (loading) {
        return <div className="p-8">Loading...</div>;
    }

    return (
        <div className="p-8 overflow-auto">
            <h2 className="text-2xl font-bold mb-6">Settings</h2>

            <div className="grid grid-cols-2 gap-6">
                <div className="bg-white p-6 rounded-lg shadow">
                    <h3 className="font-semibold mb-4">Organization Info</h3>
                    <div className="space-y-3">
                        <div>
                            <label className="text-sm text-gray-500">Organization Name</label>
                            <input
                                type="text"
                                value={tenant?.name || ''}
                                onChange={(e) => setTenant({ ...tenant, name: e.target.value })}
                                className="w-full p-2 border rounded"
                            />
                        </div>
                        <div>
                            <label className="text-sm text-gray-500">Email</label>
                            <input
                                type="email"
                                value={tenant?.email || ''}
                                onChange={(e) => setTenant({ ...tenant, email: e.target.value })}
                                className="w-full p-2 border rounded"
                            />
                        </div>
                        <div>
                            <label className="text-sm text-gray-500">Phone</label>
                            <input
                                type="text"
                                value={tenant?.phone || ''}
                                onChange={(e) => setTenant({ ...tenant, phone: e.target.value })}
                                className="w-full p-2 border rounded"
                            />
                        </div>
                        <div>
                            <label className="text-sm text-gray-500">Address</label>
                            <textarea
                                value={tenant?.address || ''}
                                onChange={(e) => setTenant({ ...tenant, address: e.target.value })}
                                className="w-full p-2 border rounded"
                                rows={2}
                            />
                        </div>
                        <button
                            onClick={updateTenant}
                            className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
                        >
                            Save Changes
                        </button>
                    </div>
                </div>

                <div className="bg-white p-6 rounded-lg shadow">
                    <h3 className="font-semibold mb-4">Subscription</h3>
                    <div className="space-y-3">
                        <div>
                            <label className="text-sm text-gray-500">Current Plan</label>
                            <p className="font-bold text-lg">{stats?.plan_name || 'Free'}</p>
                        </div>
                        <div>
                            <label className="text-sm text-gray-500">Status</label>
                            <span className={`ml-2 px-2 py-1 rounded text-sm ${
                                subscription?.status === 'active'
                                    ? 'bg-green-100 text-green-800'
                                    : 'bg-red-100 text-red-800'
                            }`}>
                                {subscription?.status || 'Unknown'}
                            </span>
                        </div>
                        <div>
                            <label className="text-sm text-gray-500">Users</label>
                            <p>{stats?.total_users || 0} / {stats?.max_users || 1}</p>
                        </div>
                        <div>
                            <label className="text-sm text-gray-500">WhatsApp Accounts</label>
                            <p>{stats?.used_wabas || 0} / {stats?.max_wabas || 1}</p>
                        </div>
                        {stats?.days_remaining > 0 && (
                            <div>
                                <label className="text-sm text-gray-500">Days Remaining</label>
                                <p>{stats.days_remaining} days</p>
                            </div>
                        )}
                        <button
                            onClick={() => setShowUpgrade(true)}
                            className="px-4 py-2 border rounded hover:bg-gray-50"
                        >
                            Change Plan
                        </button>
                    </div>
                </div>
            </div>

            <div className="mt-6 bg-white p-6 rounded-lg shadow">
                <h3 className="font-semibold mb-4">WhatsApp Account</h3>
                <div className="space-y-3">
                    <p className="text-gray-600 mb-4">
                        Connect your WhatsApp Business Account to start messaging customers.
                    </p>
                    <button
                        onClick={handleConnectWhatsApp}
                        disabled={loading}
                        className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 disabled:opacity-50"
                    >
                        {loading ? 'Connecting...' : 'Connect WhatsApp'}
                    </button>
                </div>
            </div>

            <div className="mt-6 bg-white p-6 rounded-lg shadow">
                <h3 className="font-semibold mb-4">Account Security</h3>
                <div className="space-y-3">
                    <div>
                        <label className="text-sm text-gray-500">Your Email</label>
                        <p>{auth.user?.email}</p>
                    </div>
                    <div>
                        <label className="text-sm text-gray-500">Your Role</label>
                        <span className={`ml-2 px-2 py-1 rounded text-sm ${
                            auth.user?.role === 'super_admin'
                                ? 'bg-purple-100 text-purple-800'
                                : auth.user?.role === 'admin'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-gray-100'
                        }`}>
                            {auth.user?.role}
                        </span>
                    </div>
                </div>
            </div>

            {showUpgrade && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white p-6 rounded-lg w-2xl max-h-[80vh] overflow-auto">
                        <h3 className="text-lg font-bold mb-4">Select Plan</h3>
                        <div className="space-y-4">
                            {plans.map((plan) => (
                                <div
                                    key={plan.id}
                                    className={`p-4 border rounded-lg ${
                                        plan.is_featured ? 'border-green-500 bg-green-50' : ''
                                    }`}
                                >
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
                                    <button
                                        onClick={() => upgradePlan(plan.id)}
                                        className={`mt-3 w-full px-4 py-2 rounded ${
                                            plan.is_featured
                                                ? 'bg-green-500 text-white hover:bg-green-600'
                                                : 'border border-gray-300 hover:bg-gray-50'
                                        }`}
                                    >
                                        {plan.slug === (stats?.plan_name?.toLowerCase() || 'free')
                                            ? 'Current Plan'
                                            : 'Select'}
                                    </button>
                                </div>
                            ))}
                        </div>
                        <button
                            onClick={() => setShowUpgrade(false)}
                            className="mt-4 w-full px-4 py-2 border rounded"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Settings;