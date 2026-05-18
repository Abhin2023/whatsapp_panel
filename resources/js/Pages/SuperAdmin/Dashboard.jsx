import { useState, useEffect } from 'react';
import { Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

export default function SuperAdminDashboard() {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchStats();
    }, []);

    const fetchStats = async () => {
        try {
            const res = await fetch('/api/super/stats');
            const data = await res.json();
            if (data.success) setStats(data.stats);
        } catch (err) {
            console.error(err);
        }
        setLoading(false);
    };

    const statCards = [
        { label: 'Total Tenants', value: stats?.total_tenants || 0, color: 'bg-blue-500' },
        { label: 'Active Tenants', value: stats?.active_tenants || 0, color: 'bg-green-500' },
        { label: 'Total Users', value: stats?.total_users || 0, color: 'bg-purple-500' },
        { label: 'Active Subscriptions', value: stats?.active_subscriptions || 0, color: 'bg-orange-500' },
        { label: 'Total Plans', value: stats?.total_plans || 0, color: 'bg-pink-500' },
        { label: 'Monthly Revenue', value: `$${stats?.total_revenue || 0}`, color: 'bg-teal-500' },
    ];

    return (
        <AuthenticatedLayout>
            <div className="max-w-6xl mx-auto">
                <h1 className="text-2xl font-bold mb-6">Super Admin Dashboard</h1>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                    {statCards.map((stat, i) => (
                        <div key={i} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-gray-500 text-sm">{stat.label}</p>
                                    <p className="text-3xl font-bold text-gray-900 mt-1">
                                        {loading ? '...' : stat.value}
                                    </p>
                                </div>
                                <div className={`w-14 h-14 ${stat.color} rounded-2xl flex items-center justify-center text-white text-xl font-bold`}>
                                    {stat.label.charAt(0)}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Link href="/super/plans" className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition">
                        <h2 className="text-lg font-semibold mb-2">Manage Plans</h2>
                        <p className="text-gray-500">Create and manage subscription plans</p>
                    </Link>
                    <Link href="/super/tenants" className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition">
                        <h2 className="text-lg font-semibold mb-2">Manage Tenants</h2>
                        <p className="text-gray-500">View and manage all tenant organizations</p>
                    </Link>
                </div>

                {stats?.recent_tenants?.length > 0 && (
                    <div className="mt-8 bg-white rounded-2xl shadow-sm border border-gray-100">
                        <div className="px-6 py-4 border-b border-gray-100">
                            <h2 className="text-lg font-semibold">Recent Tenants</h2>
                        </div>
                        <div className="divide-y">
                            {stats.recent_tenants.map((tenant) => (
                                <div key={tenant.id} className="px-6 py-4 flex items-center justify-between">
                                    <div>
                                        <Link href={`/super/tenants/${tenant.id}`} className="font-medium text-blue-600 hover:underline">
                                            {tenant.name}
                                        </Link>
                                        <p className="text-sm text-gray-500">{tenant.email}</p>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <span className="text-sm text-gray-400">{tenant.plan_name}</span>
                                        <span className={`px-2 py-1 rounded text-xs ${
                                            tenant.status === 'active' ? 'bg-green-100 text-green-800' :
                                            tenant.status === 'suspended' ? 'bg-yellow-100 text-yellow-800' :
                                            'bg-red-100 text-red-800'
                                        }`}>
                                            {tenant.status}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
