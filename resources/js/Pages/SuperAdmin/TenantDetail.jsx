import { useState, useEffect } from 'react';
import { usePage, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

export default function SuperAdminTenantDetail() {
    const { props } = usePage();
    const initialTenant = props.tenant;
    const [tenant, setTenant] = useState(initialTenant);
    const [subscription, setSubscription] = useState(null);
    const [users, setUsers] = useState([]);
    const [plans, setPlans] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showExtend, setShowExtend] = useState(false);
    const [showChangePlan, setShowChangePlan] = useState(false);
    const [extendDate, setExtendDate] = useState('');

    useEffect(() => {
        fetchTenantDetail();
        fetchPlans();
    }, []);

    const fetchTenantDetail = async () => {
        try {
            const res = await fetch(`/api/super/tenants/${initialTenant.id}`);
            const data = await res.json();
            if (data.success) {
                setTenant(data.tenant);
                setSubscription(data.tenant.subscription);
                setUsers(data.tenant.users || []);
            }
        } catch (err) { console.error(err); }
        setLoading(false);
    };

    const fetchPlans = async () => {
        try {
            const res = await fetch('/api/super/plans');
            const data = await res.json();
            if (data.success) setPlans(data.plans);
        } catch (err) { console.error(err); }
    };

    const handleExtend = async () => {
        if (!extendDate) return;
        try {
            const res = await fetch(`/api/super/tenants/${tenant.id}/extend`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ expires_at: extendDate }),
            });
            const data = await res.json();
            if (data.success) {
                setShowExtend(false);
                fetchTenantDetail();
            } else alert(data.error || 'Failed to extend');
        } catch (err) { alert('Failed to extend'); }
    };

    const handleChangePlan = async (planId) => {
        try {
            const res = await fetch(`/api/super/tenants/${tenant.id}/change-plan`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ plan_id: planId }),
            });
            const data = await res.json();
            if (data.success) {
                setShowChangePlan(false);
                fetchTenantDetail();
            } else alert(data.error || 'Failed to change plan');
        } catch (err) { alert('Failed to change plan'); }
    };

    return (
        <AuthenticatedLayout>
            <div className="max-w-4xl mx-auto">
                <Link href="/super/tenants" className="text-blue-600 hover:underline text-sm mb-4 inline-block">&larr; Back to Tenants</Link>
                <h1 className="text-2xl font-bold mb-6">{tenant?.name}</h1>

                <div className="grid grid-cols-2 gap-6">
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                        <h2 className="text-lg font-semibold mb-4">Organization Info</h2>
                        <div className="space-y-3">
                            <div><span className="text-sm text-gray-500">Name:</span> <span className="font-medium">{tenant?.name}</span></div>
                            <div><span className="text-sm text-gray-500">Email:</span> <span>{tenant?.email}</span></div>
                            <div><span className="text-sm text-gray-500">Phone:</span> <span>{tenant?.phone || 'N/A'}</span></div>
                            <div><span className="text-sm text-gray-500">Address:</span> <span>{tenant?.address || 'N/A'}</span></div>
                            <div><span className="text-sm text-gray-500">Status:</span>
                                <span className={`ml-2 px-2 py-1 rounded text-xs ${
                                    tenant?.status === 'active' ? 'bg-green-100 text-green-800' :
                                    tenant?.status === 'suspended' ? 'bg-yellow-100 text-yellow-800' :
                                    'bg-red-100 text-red-800'
                                }`}>{tenant?.status}</span>
                            </div>
                            <div><span className="text-sm text-gray-500">Created:</span> <span>{tenant?.created_at ? new Date(tenant.created_at).toLocaleDateString() : 'N/A'}</span></div>
                        </div>
                    </div>

                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                        <h2 className="text-lg font-semibold mb-4">Subscription</h2>
                        {subscription ? (
                            <div className="space-y-3">
                                <div><span className="text-sm text-gray-500">Plan:</span> <span className="font-bold">{subscription.plan_name}</span></div>
                                <div><span className="text-sm text-gray-500">Status:</span>
                                    <span className={`ml-2 px-2 py-1 rounded text-xs ${subscription.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                        {subscription.status}
                                    </span>
                                </div>
                                <div><span className="text-sm text-gray-500">Price:</span> <span>${subscription.price}/{subscription.billing_cycle}</span></div>
                                <div><span className="text-sm text-gray-500">Users:</span> <span>{users.length} / {subscription.max_users === -1 ? '∞' : subscription.max_users}</span></div>
                                <div><span className="text-sm text-gray-500">Started:</span> <span>{subscription.starts_at ? new Date(subscription.starts_at).toLocaleDateString() : 'N/A'}</span></div>
                                <div><span className="text-sm text-gray-500">Expires:</span>
                                    <span className={subscription.expires_at && new Date(subscription.expires_at) < new Date() ? 'text-red-600 font-medium' : ''}>
                                        {' '}{subscription.expires_at ? new Date(subscription.expires_at).toLocaleDateString() : 'Never'}
                                    </span>
                                </div>
                                <div className="flex gap-2 mt-4">
                                    <button onClick={() => setShowExtend(true)} className="px-3 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 text-sm">Extend Date</button>
                                    <button onClick={() => setShowChangePlan(true)} className="px-3 py-2 bg-green-500 text-white rounded hover:bg-green-600 text-sm">Change Plan</button>
                                </div>
                            </div>
                        ) : <p className="text-gray-500">No active subscription</p>}
                    </div>
                </div>

                <div className="mt-6 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                    <h2 className="text-lg font-semibold mb-4">Users ({users.length})</h2>
                    <table className="w-full">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-4 py-3 text-left text-sm">Name</th>
                                <th className="px-4 py-3 text-left text-sm">Email</th>
                                <th className="px-4 py-3 text-left text-sm">Role</th>
                                <th className="px-4 py-3 text-left text-sm">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.map(user => (
                                <tr key={user.id} className="border-t">
                                    <td className="px-4 py-3">{user.name}</td>
                                    <td className="px-4 py-3 text-sm">{user.email}</td>
                                    <td className="px-4 py-3">
                                        <span className={`px-2 py-1 rounded text-xs ${user.role === 'admin' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100'}`}>
                                            {user.role}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className={`px-2 py-1 rounded text-xs ${user.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                            {user.is_active ? 'Active' : 'Inactive'}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {showExtend && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                        <div className="bg-white p-6 rounded-lg w-96">
                            <h3 className="text-lg font-bold mb-4">Extend Subscription</h3>
                            <label className="block text-sm font-medium mb-2">New Expiry Date</label>
                            <input type="date" value={extendDate} onChange={e => setExtendDate(e.target.value)} className="w-full p-2 border rounded mb-4" />
                            <div className="flex gap-2">
                                <button onClick={() => setShowExtend(false)} className="flex-1 px-4 py-2 border rounded">Cancel</button>
                                <button onClick={handleExtend} className="flex-1 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600">Extend</button>
                            </div>
                        </div>
                    </div>
                )}

                {showChangePlan && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                        <div className="bg-white p-6 rounded-lg w-96">
                            <h3 className="text-lg font-bold mb-4">Change Plan</h3>
                            <div className="space-y-2 max-h-60 overflow-auto">
                                {plans.map(plan => (
                                    <button
                                        key={plan.id}
                                        onClick={() => handleChangePlan(plan.id)}
                                        className={`w-full p-3 text-left border rounded hover:bg-gray-50 ${plan.id === subscription?.plan_id ? 'bg-green-50 border-green-300' : ''}`}
                                    >
                                        <span className="font-medium">{plan.name}</span>
                                        <span className="float-right text-sm">${plan.price}/{plan.billing_cycle}</span>
                                    </button>
                                ))}
                            </div>
                            <button onClick={() => setShowChangePlan(false)} className="mt-4 w-full px-4 py-2 border rounded">Cancel</button>
                        </div>
                    </div>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
