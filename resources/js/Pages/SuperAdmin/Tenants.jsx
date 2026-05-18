import { useState, useEffect } from 'react';
import { Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

export default function SuperAdminTenants() {
    const [tenants, setTenants] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('');

    useEffect(() => { fetchTenants(); }, [search, statusFilter]);

    const fetchTenants = async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (search) params.set('search', search);
            if (statusFilter) params.set('status', statusFilter);
            const res = await fetch(`/api/super/tenants?${params}`);
            const data = await res.json();
            if (data.success) setTenants(data.tenants.data || []);
        } catch (err) { console.error(err); }
        setLoading(false);
    };

    const handleStatusChange = async (id, status) => {
        try {
            await fetch(`/api/super/tenants/${id}/status`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status }),
            });
            fetchTenants();
        } catch (err) { alert('Failed to update status'); }
    };

    return (
        <AuthenticatedLayout>
            <div className="max-w-6xl mx-auto">
                <h1 className="text-2xl font-bold mb-6">Tenant Management</h1>

                <div className="flex gap-4 mb-6">
                    <input
                        type="text"
                        placeholder="Search tenants..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        className="flex-1 p-2 border rounded-lg"
                    />
                    <select
                        value={statusFilter}
                        onChange={e => setStatusFilter(e.target.value)}
                        className="p-2 border rounded-lg"
                    >
                        <option value="">All Status</option>
                        <option value="active">Active</option>
                        <option value="suspended">Suspended</option>
                        <option value="cancelled">Cancelled</option>
                    </select>
                </div>

                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                    <table className="w-full">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-4 py-3 text-left">Name</th>
                                <th className="px-4 py-3 text-left">Email</th>
                                <th className="px-4 py-3 text-left">Plan</th>
                                <th className="px-4 py-3 text-left">Users</th>
                                <th className="px-4 py-3 text-left">Status</th>
                                <th className="px-4 py-3 text-left">Joined</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {tenants.map((tenant) => (
                                <tr key={tenant.id} className="border-t hover:bg-gray-50">
                                    <td className="px-4 py-3">
                                        <Link href={`/super/tenants/${tenant.id}`} className="font-medium text-blue-600 hover:underline">
                                            {tenant.name}
                                        </Link>
                                    </td>
                                    <td className="px-4 py-3 text-sm">{tenant.email}</td>
                                    <td className="px-4 py-3 text-sm">{tenant.subscription?.plan_name || 'N/A'}</td>
                                    <td className="px-4 py-3 text-sm">{tenant.users_count || 0}</td>
                                    <td className="px-4 py-3">
                                        <select
                                            value={tenant.status}
                                            onChange={e => handleStatusChange(tenant.id, e.target.value)}
                                            className={`text-xs p-1 rounded border ${
                                                tenant.status === 'active' ? 'bg-green-50 text-green-800 border-green-200' :
                                                tenant.status === 'suspended' ? 'bg-yellow-50 text-yellow-800 border-yellow-200' :
                                                'bg-red-50 text-red-800 border-red-200'
                                            }`}
                                        >
                                            <option value="active">Active</option>
                                            <option value="suspended">Suspended</option>
                                            <option value="cancelled">Cancelled</option>
                                        </select>
                                    </td>
                                    <td className="px-4 py-3 text-sm text-gray-500">
                                        {new Date(tenant.created_at).toLocaleDateString()}
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        <Link href={`/super/tenants/${tenant.id}`} className="text-blue-600 hover:underline text-sm">
                                            View Details
                                        </Link>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
