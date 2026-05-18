import { useState, useEffect } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import CreateTemplateModal from '@/components/templates/CreateTemplateModal';

export default function Templates() {
    const [wabas, setWabas] = useState([]);
    const [selectedWabaId, setSelectedWabaId] = useState(null);
    const [templates, setTemplates] = useState([]);
    const [loading, setLoading] = useState(true);
    const [syncing, setSyncing] = useState(false);
    const [showCreate, setShowCreate] = useState(false);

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
        fetch(`/api/whatsapp/templates/${selectedWabaId}`)
            .then(r => r.json())
            .then(data => {
                if (data.success) setTemplates(data.templates);
            })
            .catch(() => {})
            .finally(() => setLoading(false));
    }, [selectedWabaId]);

    const handleSync = async () => {
        if (!selectedWabaId) return;
        setSyncing(true);
        const resp = await fetch(`/api/whatsapp/templates/sync/${selectedWabaId}`, {
            method: 'POST',
            headers: { 'X-CSRF-TOKEN': document.querySelector('meta[name=csrf-token]')?.content },
        });
        const data = await resp.json();
        if (data.success) {
            const r = await fetch(`/api/whatsapp/templates/${selectedWabaId}`);
            const d = await r.json();
            if (d.success) setTemplates(d.templates);
        }
        setSyncing(false);
    };

    const handleDelete = async (id) => {
        if (!confirm('Delete this template?')) return;
        const resp = await fetch(`/api/whatsapp/templates/${id}`, {
            method: 'DELETE',
            headers: { 'X-CSRF-TOKEN': document.querySelector('meta[name=csrf-token]')?.content },
        });
        const data = await resp.json();
        if (data.success) {
            setTemplates(prev => prev.filter(t => t.id !== id));
        }
    };

    const connected = wabas.length > 0;
    const statusBadge = (status) => {
        const colors = { APPROVED: 'bg-green-100 text-green-700', PENDING: 'bg-yellow-100 text-yellow-700', REJECTED: 'bg-red-100 text-red-700', PENDING_DELETION: 'bg-gray-100 text-gray-500' };
        return colors[status] || 'bg-gray-100 text-gray-600';
    };

    return (
        <AuthenticatedLayout>
            <div className="max-w-6xl mx-auto">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                    <h1 className="text-2xl font-bold">Message Templates</h1>
                    {connected && (
                        <div className="flex gap-2">
                            {wabas.length > 1 && (
                                <select value={selectedWabaId || ''} onChange={e => setSelectedWabaId(Number(e.target.value))}
                                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500">
                                    {wabas.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                                </select>
                            )}
                            <button onClick={handleSync} disabled={syncing}
                                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition disabled:opacity-50">
                                {syncing ? 'Syncing...' : '🔄 Sync'}
                            </button>
                            <button onClick={() => setShowCreate(true)}
                                className="px-4 py-2 bg-green-500 text-white rounded-lg text-sm font-medium hover:bg-green-600 transition">
                                + New Template
                            </button>
                        </div>
                    )}
                </div>

                {!connected ? (
                    <div className="bg-white rounded-lg shadow p-8 text-center">
                        <div className="text-6xl mb-4">📝</div>
                        <h2 className="text-xl font-semibold mb-2">WhatsApp Templates</h2>
                        <p className="text-gray-600 mb-4">Connect your WhatsApp Business Account to manage templates.</p>
                        <a href="/settings" className="inline-block px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600">
                            Connect WhatsApp
                        </a>
                    </div>
                ) : (
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                        <table className="w-full">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Category</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Language</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Body</th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                                {loading ? (
                                    <tr><td colSpan={6} className="px-6 py-8 text-center text-gray-400">Loading...</td></tr>
                                ) : templates.length === 0 ? (
                                    <tr><td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                                        No templates yet. Create one or sync from Meta.
                                    </td></tr>
                                ) : templates.map(t => (
                                    <tr key={t.id} className="hover:bg-gray-50">
                                        <td className="px-6 py-4 font-medium text-gray-900">{t.name}</td>
                                        <td className="px-6 py-4 text-sm text-gray-600">{t.category}</td>
                                        <td className="px-6 py-4 text-sm text-gray-600">{t.language}</td>
                                        <td className="px-6 py-4">
                                            <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${statusBadge(t.status)}`}>
                                                {t.status || 'LOCAL'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">{t.body}</td>
                                        <td className="px-6 py-4 text-right">
                                            <button onClick={() => handleDelete(t.id)}
                                                className="text-red-500 hover:text-red-700 text-sm font-medium">
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
            {showCreate && selectedWabaId && (
                <CreateTemplateModal
                    wabaId={selectedWabaId}
                    onCreated={() => {
                        fetch(`/api/whatsapp/templates/${selectedWabaId}`)
                            .then(r => r.json())
                            .then(data => { if (data.success) setTemplates(data.templates); });
                    }}
                    onClose={() => setShowCreate(false)}
                />
            )}
        </AuthenticatedLayout>
    );
}
