import { useState, useEffect } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

export default function SuperAdminPlans() {
    const [plans, setPlans] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editingPlan, setEditingPlan] = useState(null);
    const [form, setForm] = useState({
        name: '', description: '', price: 0, billing_cycle: 'monthly',
        max_users: 1, max_wabas: 1, max_messages: 1000, max_contacts: 100,
        has_api_access: false, has_webhooks: false, has_multiple_wabas: false,
        is_active: true, is_featured: false, sort_order: 0,
    });

    useEffect(() => { fetchPlans(); }, []);

    const fetchPlans = async () => {
        try {
            const res = await fetch('/api/super/plans');
            const data = await res.json();
            if (data.success) setPlans(data.plans);
        } catch (err) { console.error(err); }
        setLoading(false);
    };

    const openCreate = () => {
        setEditingPlan(null);
        setForm({ name: '', description: '', price: 0, billing_cycle: 'monthly',
            max_users: 1, max_wabas: 1, max_messages: 1000, max_contacts: 100,
            has_api_access: false, has_webhooks: false, has_multiple_wabas: false,
            is_active: true, is_featured: false, sort_order: 0 });
        setShowModal(true);
    };

    const openEdit = (plan) => {
        setEditingPlan(plan);
        setForm({ ...plan });
        setShowModal(true);
    };

    const handleSave = async () => {
        const url = editingPlan
            ? `/api/super/plans/${editingPlan.id}`
            : '/api/super/plans';
        const method = editingPlan ? 'PUT' : 'POST';

        try {
            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form),
            });
            const data = await res.json();
            if (data.success) {
                setShowModal(false);
                fetchPlans();
            } else {
                alert(data.error || 'Failed to save plan');
            }
        } catch (err) { alert('Failed to save plan'); }
    };

    const handleDelete = async (id) => {
        if (!confirm('Delete this plan?')) return;
        try {
            const res = await fetch(`/api/super/plans/${id}`, { method: 'DELETE' });
            const data = await res.json();
            if (data.success) fetchPlans();
            else alert(data.error || 'Cannot delete plan');
        } catch (err) { alert('Failed to delete'); }
    };

    return (
        <AuthenticatedLayout>
            <div className="max-w-6xl mx-auto">
                <div className="flex justify-between items-center mb-6">
                    <h1 className="text-2xl font-bold">Plan Management</h1>
                    <button onClick={openCreate} className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600">
                        + Create Plan
                    </button>
                </div>

                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                    <table className="w-full">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-4 py-3 text-left">Name</th>
                                <th className="px-4 py-3 text-left">Price</th>
                                <th className="px-4 py-3 text-left">Billing</th>
                                <th className="px-4 py-3 text-left">Users</th>
                                <th className="px-4 py-3 text-left">WABAs</th>
                                <th className="px-4 py-3 text-left">Status</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {plans.map((plan) => (
                                <tr key={plan.id} className="border-t hover:bg-gray-50">
                                    <td className="px-4 py-3 font-medium">{plan.name}</td>
                                    <td className="px-4 py-3">${plan.price}</td>
                                    <td className="px-4 py-3 text-sm">{plan.billing_cycle}</td>
                                    <td className="px-4 py-3">{plan.max_users === -1 ? '∞' : plan.max_users}</td>
                                    <td className="px-4 py-3">{plan.max_wabas === -1 ? '∞' : plan.max_wabas}</td>
                                    <td className="px-4 py-3">
                                        <span className={`px-2 py-1 rounded text-xs ${plan.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                            {plan.is_active ? 'Active' : 'Inactive'}
                                        </span>
                                        {plan.is_featured && <span className="ml-1 px-2 py-1 rounded text-xs bg-yellow-100 text-yellow-800">Featured</span>}
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        <button onClick={() => openEdit(plan)} className="text-blue-600 hover:underline mr-3">Edit</button>
                                        <button onClick={() => handleDelete(plan.id)} className="text-red-600 hover:underline">Delete</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {showModal && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                        <div className="bg-white p-6 rounded-lg w-full max-w-2xl max-h-[90vh] overflow-auto">
                            <h2 className="text-lg font-bold mb-4">{editingPlan ? 'Edit Plan' : 'Create Plan'}</h2>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="col-span-2">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                                    <input type="text" value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="w-full p-2 border rounded" />
                                </div>
                                <div className="col-span-2">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                                    <textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} className="w-full p-2 border rounded" rows={2} />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Price ($)</label>
                                    <input type="number" step="0.01" value={form.price} onChange={e => setForm({...form, price: parseFloat(e.target.value) || 0})} className="w-full p-2 border rounded" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Billing Cycle</label>
                                    <select value={form.billing_cycle} onChange={e => setForm({...form, billing_cycle: e.target.value})} className="w-full p-2 border rounded">
                                        <option value="monthly">Monthly</option>
                                        <option value="yearly">Yearly</option>
                                        <option value="lifetime">Lifetime</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Max Users (-1 = unlimited)</label>
                                    <input type="number" value={form.max_users} onChange={e => setForm({...form, max_users: parseInt(e.target.value) || 0})} className="w-full p-2 border rounded" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Max WABAs (-1 = unlimited)</label>
                                    <input type="number" value={form.max_wabas} onChange={e => setForm({...form, max_wabas: parseInt(e.target.value) || 0})} className="w-full p-2 border rounded" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Max Messages (-1 = unlimited)</label>
                                    <input type="number" value={form.max_messages} onChange={e => setForm({...form, max_messages: parseInt(e.target.value) || 0})} className="w-full p-2 border rounded" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Max Contacts (-1 = unlimited)</label>
                                    <input type="number" value={form.max_contacts} onChange={e => setForm({...form, max_contacts: parseInt(e.target.value) || 0})} className="w-full p-2 border rounded" />
                                </div>
                                <div className="col-span-2 grid grid-cols-3 gap-4">
                                    <label className="flex items-center gap-2">
                                        <input type="checkbox" checked={form.has_api_access} onChange={e => setForm({...form, has_api_access: e.target.checked})} />
                                        <span className="text-sm">API Access</span>
                                    </label>
                                    <label className="flex items-center gap-2">
                                        <input type="checkbox" checked={form.has_webhooks} onChange={e => setForm({...form, has_webhooks: e.target.checked})} />
                                        <span className="text-sm">Webhooks</span>
                                    </label>
                                    <label className="flex items-center gap-2">
                                        <input type="checkbox" checked={form.has_multiple_wabas} onChange={e => setForm({...form, has_multiple_wabas: e.target.checked})} />
                                        <span className="text-sm">Multiple WABAs</span>
                                    </label>
                                    <label className="flex items-center gap-2">
                                        <input type="checkbox" checked={form.is_active} onChange={e => setForm({...form, is_active: e.target.checked})} />
                                        <span className="text-sm">Active</span>
                                    </label>
                                    <label className="flex items-center gap-2">
                                        <input type="checkbox" checked={form.is_featured} onChange={e => setForm({...form, is_featured: e.target.checked})} />
                                        <span className="text-sm">Featured</span>
                                    </label>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Sort Order</label>
                                    <input type="number" value={form.sort_order} onChange={e => setForm({...form, sort_order: parseInt(e.target.value) || 0})} className="w-full p-2 border rounded" />
                                </div>
                            </div>
                            <div className="flex gap-2 mt-6">
                                <button onClick={() => setShowModal(false)} className="flex-1 px-4 py-2 border rounded">Cancel</button>
                                <button onClick={handleSave} className="flex-1 px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600">Save</button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
