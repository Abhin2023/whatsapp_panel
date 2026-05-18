import { useState, useEffect } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

export default function Contacts() {
    const [wabas, setWabas] = useState([]);
    const [selectedWabaId, setSelectedWabaId] = useState(null);
    const [contacts, setContacts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState({ phone: '', name: '', email: '', company: '' });
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        fetch('/api/whatsapp/wabas')
            .then(r => r.json())
            .then(data => {
                if (data.success && data.wabas.length > 0) {
                    setWabas(data.wabas);
                    setSelectedWabaId(data.wabas[0].id);
                }
            })
            .catch(() => {});
    }, []);

    useEffect(() => {
        if (!selectedWabaId) return;
        setLoading(true);
        const params = new URLSearchParams();
        if (search) params.set('search', search);
        fetch(`/api/whatsapp/contacts/${selectedWabaId}?${params}`)
            .then(r => r.json())
            .then(data => {
                if (data.success) setContacts(data.contacts);
            })
            .catch(() => {})
            .finally(() => setLoading(false));
    }, [selectedWabaId, search]);

    const resetForm = () => {
        setForm({ phone: '', name: '', email: '', company: '' });
        setEditing(null);
        setShowForm(false);
    };

    const handleEdit = (c) => {
        setForm({ phone: c.phone, name: c.name || '', email: c.email || '', company: c.company || '' });
        setEditing(c.id);
        setShowForm(true);
    };

    const handleSave = async () => {
        if (!form.phone.trim() || !selectedWabaId) return;
        setSaving(true);
        const url = editing
            ? `/api/whatsapp/contacts/${editing}`
            : `/api/whatsapp/contacts/${selectedWabaId}`;
        const method = editing ? 'PUT' : 'POST';

        const resp = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': document.querySelector('meta[name=csrf-token]')?.content },
            body: JSON.stringify(form),
        });
        const data = await resp.json();
        if (data.success) {
            const r = await fetch(`/api/whatsapp/contacts/${selectedWabaId}?${new URLSearchParams({ search })}`);
            const d = await r.json();
            if (d.success) setContacts(d.contacts);
            resetForm();
        }
        setSaving(false);
    };

    const handleDelete = async (id) => {
        if (!confirm('Delete this contact?')) return;
        const resp = await fetch(`/api/whatsapp/contacts/${id}`, {
            method: 'DELETE',
            headers: { 'X-CSRF-TOKEN': document.querySelector('meta[name=csrf-token]')?.content },
        });
        const data = await resp.json();
        if (data.success) {
            setContacts(prev => prev.filter(c => c.id !== id));
        }
    };

    const handleImport = async () => {
        if (!selectedWabaId) return;
        const resp = await fetch(`/api/whatsapp/contacts/import/${selectedWabaId}`, {
            method: 'POST',
            headers: { 'X-CSRF-TOKEN': document.querySelector('meta[name=csrf-token]')?.content },
        });
        const data = await resp.json();
        if (data.success) {
            const r = await fetch(`/api/whatsapp/contacts/${selectedWabaId}`);
            const d = await r.json();
            if (d.success) setContacts(d.contacts);
        }
    };

    const connected = wabas.length > 0;

    return (
        <AuthenticatedLayout>
            <div className="max-w-6xl mx-auto">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                    <h1 className="text-2xl font-bold">Contacts</h1>
                    {connected && (
                        <div className="flex gap-2 flex-wrap">
                            {wabas.length > 1 && (
                                <select value={selectedWabaId || ''} onChange={e => setSelectedWabaId(Number(e.target.value))}
                                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500">
                                    {wabas.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                                </select>
                            )}
                            <button onClick={handleImport}
                                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition">
                                📥 Import
                            </button>
                            <button onClick={() => { resetForm(); setShowForm(true); }}
                                className="px-4 py-2 bg-green-500 text-white rounded-lg text-sm font-medium hover:bg-green-600 transition">
                                + Add Contact
                            </button>
                        </div>
                    )}
                </div>

                {!connected ? (
                    <div className="bg-white rounded-lg shadow p-8 text-center">
                        <div className="text-6xl mb-4">👥</div>
                        <h2 className="text-xl font-semibold mb-2">WhatsApp Contacts</h2>
                        <p className="text-gray-600 mb-4">Connect your WhatsApp Business Account to manage contacts.</p>
                        <a href="/settings" className="inline-block px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600">Connect WhatsApp</a>
                    </div>
                ) : (
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                        <div className="p-4 border-b border-gray-200 bg-gray-50">
                            <input type="text" placeholder="Search by name or phone..." value={search} onChange={e => setSearch(e.target.value)}
                                className="w-full max-w-md px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
                        </div>
                        <table className="w-full">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Phone</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Company</th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                                {loading ? (
                                    <tr><td colSpan={5} className="px-6 py-8 text-center text-gray-400">Loading...</td></tr>
                                ) : contacts.length === 0 ? (
                                    <tr><td colSpan={5} className="px-6 py-8 text-center text-gray-500">No contacts found.</td></tr>
                                ) : contacts.map(c => (
                                    <tr key={c.id} className="hover:bg-gray-50">
                                        <td className="px-6 py-4 font-medium text-gray-900">{c.name || '—'}</td>
                                        <td className="px-6 py-4 text-sm text-gray-600">{c.phone}</td>
                                        <td className="px-6 py-4 text-sm text-gray-600">{c.email || '—'}</td>
                                        <td className="px-6 py-4 text-sm text-gray-600">{c.company || '—'}</td>
                                        <td className="px-6 py-4 text-right space-x-2">
                                            <button onClick={() => handleEdit(c)} className="text-green-600 hover:text-green-700 text-sm font-medium">Edit</button>
                                            <button onClick={() => handleDelete(c.id)} className="text-red-500 hover:text-red-700 text-sm font-medium">Delete</button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {showForm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={resetForm}>
                    <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
                        <h2 className="text-lg font-bold text-gray-900 mb-4">{editing ? 'Edit Contact' : 'Add Contact'}</h2>
                        <div className="space-y-3">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Phone *</label>
                                <input type="text" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                                    value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="+1234567890" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                                <input type="text" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                                    value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="John Doe" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                                <input type="email" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                                    value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="john@example.com" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Company</label>
                                <input type="text" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                                    value={form.company} onChange={e => setForm(f => ({ ...f, company: e.target.value }))} placeholder="Acme Inc" />
                            </div>
                        </div>
                        <div className="flex justify-end gap-2 mt-6">
                            <button onClick={resetForm} className="px-4 py-2 text-gray-500 hover:text-gray-700 text-sm">Cancel</button>
                            <button onClick={handleSave} disabled={saving || !form.phone.trim()}
                                className="px-6 py-2 bg-green-500 text-white rounded-lg text-sm font-medium hover:bg-green-600 transition disabled:opacity-50">
                                {saving ? 'Saving...' : 'Save'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
