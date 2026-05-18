import { useState, useEffect } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import usePageVisible from '@/hooks/usePageVisible';

export default function Campaigns() {
    const [view, setView] = useState('list');
    const [campaigns, setCampaigns] = useState([]);
    const [currentCampaign, setCurrentCampaign] = useState(null);
    const [wabas, setWabas] = useState([]);
    const [selectedWaba, setSelectedWaba] = useState(null);
    const [templates, setTemplates] = useState([]);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });
    const [form, setForm] = useState({
        name: '', waba_id: '', template_id: '', message_body: '',
        interval_seconds: 3, contacts: [],
    });
    const [showImportModal, setShowImportModal] = useState(false);
    const [importResult, setImportResult] = useState(null);
    const [importFile, setImportFile] = useState(null);
    const [pollInterval, setPollInterval] = useState(null);
    const visible = usePageVisible();

    useEffect(() => {
        fetchWabas();
    }, []);

    useEffect(() => {
        return () => { if (pollInterval) clearInterval(pollInterval); };
    }, [pollInterval]);

    const showMsg = (type, text) => {
        setMessage({ type, text });
        setTimeout(() => setMessage({ type: '', text: '' }), 5000);
    };

    const fetchWabas = async () => {
        try {
            const res = await fetch('/api/whatsapp/wabas');
            const data = await res.json();
            if (data.success) {
                setWabas(data.wabas || []);
                if (data.wabas?.length > 0 && !selectedWaba) {
                    setSelectedWaba(data.wabas[0].id);
                }
            }
        } catch (err) { console.error(err); }
    };

    const fetchCampaigns = async () => {
        if (!selectedWaba) return;
        try {
            const res = await fetch(`/api/whatsapp/campaigns?waba_id=${selectedWaba}`);
            const data = await res.json();
            if (data.success) setCampaigns(data.campaigns || []);
        } catch (err) { console.error(err); }
    };

    const fetchTemplates = async () => {
        if (!selectedWaba) return;
        try {
            const res = await fetch(`/api/whatsapp/campaigns/templates/list?waba_id=${selectedWaba}`);
            const data = await res.json();
            if (data.success) setTemplates(data.templates || []);
        } catch (err) { console.error(err); }
    };

    const fetchCampaignDetail = async (id) => {
        try {
            const res = await fetch(`/api/whatsapp/campaigns/${id}`);
            const data = await res.json();
            if (data.success) setCurrentCampaign(data.campaign);
        } catch (err) { console.error(err); }
    };

    useEffect(() => {
        if (view === 'list') fetchCampaigns();
        if (view === 'create') fetchTemplates();
    }, [view, selectedWaba]);

    const startPolling = (id) => {
        if (pollInterval) clearInterval(pollInterval);
        const interval = setInterval(() => { if (visible) fetchCampaignDetail(id); }, 5000);
        setPollInterval(interval);
    };

    const handleCreate = async () => {
        if (!form.name || !form.waba_id || form.contacts.length === 0) {
            showMsg('error', 'Name, WABA, and at least one contact required');
            return;
        }
        setLoading(true);
        try {
            const res = await fetch('/api/whatsapp/campaigns', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form),
            });
            const data = await res.json();
            if (data.success) {
                showMsg('success', 'Campaign created!');
                setView('list');
                setForm({ name: '', waba_id: selectedWaba || '', template_id: '', message_body: '', interval_seconds: 3, contacts: [] });
                setImportResult(null);
                fetchCampaigns();
            } else showMsg('error', data.error || 'Failed to create');
        } catch (err) { showMsg('error', 'Failed to create'); }
        setLoading(false);
    };

    const handleStart = async (id) => {
        try {
            const res = await fetch(`/api/whatsapp/campaigns/${id}/start`, { method: 'POST' });
            const data = await res.json();
            if (data.success) {
                showMsg('success', 'Campaign started!');
                setTimeout(() => { setView('list'); fetchCampaigns(); }, 1000);
            } else showMsg('error', data.error || 'Failed to start');
        } catch (err) { showMsg('error', 'Failed to start'); }
    };

    const handlePause = async (id) => {
        try {
            const res = await fetch(`/api/whatsapp/campaigns/${id}/pause`, { method: 'POST' });
            const data = await res.json();
            if (data.success) {
                showMsg('success', 'Campaign paused');
                fetchCampaignDetail(id);
            }
        } catch (err) { showMsg('error', 'Failed to pause'); }
    };

    const handleDelete = async (id) => {
        if (!confirm('Delete this campaign?')) return;
        try {
            const res = await fetch(`/api/whatsapp/campaigns/${id}`, { method: 'DELETE' });
            const data = await res.json();
            if (data.success) { fetchCampaigns(); showMsg('success', 'Deleted'); }
            else showMsg('error', data.error || 'Failed to delete');
        } catch (err) { showMsg('error', 'Failed to delete'); }
    };

    const handleImport = async () => {
        if (!importFile) { showMsg('error', 'Select a file'); return; }
        setLoading(true);
        const fd = new FormData();
        fd.append('file', importFile);
        try {
            const res = await fetch('/api/whatsapp/campaigns/import-contacts', { method: 'POST', body: fd });
            const data = await res.json();
            if (data.success) {
                setImportResult(data);
                setForm(prev => ({ ...prev, contacts: data.contacts }));
                setShowImportModal(false);
                showMsg('success', `Imported ${data.total} contacts!`);
            } else showMsg('error', data.error || 'Failed to import');
        } catch (err) { showMsg('error', 'Failed to import'); }
        setLoading(false);
    };

    const goToDetail = (id) => {
        setView('detail');
        fetchCampaignDetail(id);
        startPolling(id);
    };

    const downloadReport = (id) => {
        window.open(`/api/whatsapp/campaigns/${id}/download`, '_blank');
    };

    const statusBadge = (status) => {
        const colors = {
            draft: 'bg-gray-100 text-gray-800', scheduled: 'bg-blue-100 text-blue-800',
            running: 'bg-green-100 text-green-800', paused: 'bg-yellow-100 text-yellow-800',
            completed: 'bg-green-100 text-green-800', failed: 'bg-red-100 text-red-800',
        };
        return <span className={`px-2 py-1 rounded text-xs font-medium ${colors[status] || 'bg-gray-100'}`}>{status}</span>;
    };

    return (
        <AuthenticatedLayout>
            <div className="max-w-6xl mx-auto">
                {message.text && (
                    <div className={`mb-4 p-3 rounded ${message.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{message.text}</div>
                )}

                {view === 'list' && (
                    <>
                        <div className="flex justify-between items-center mb-6">
                            <div>
                                <h1 className="text-2xl font-bold">Campaigns</h1>
                                <p className="text-gray-500 text-sm">Create and manage bulk messaging campaigns</p>
                            </div>
                            <div className="flex gap-3 items-center">
                                <select value={selectedWaba || ''} onChange={e => setSelectedWaba(parseInt(e.target.value))}
                                    className="p-2 border rounded-lg text-sm">
                                    {wabas.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                                </select>
                                <button onClick={() => { setView('create'); setImportResult(null); setForm({ ...form, waba_id: selectedWaba || '' }); }}
                                    className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600">+ New Campaign</button>
                            </div>
                        </div>

                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                            <table className="w-full">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-4 py-3 text-left">Name</th>
                                        <th className="px-4 py-3 text-left">Template</th>
                                        <th className="px-4 py-3 text-left">Status</th>
                                        <th className="px-4 py-3 text-left">Progress</th>
                                        <th className="px-4 py-3 text-left">Sent / Failed</th>
                                        <th className="px-4 py-3 text-left">Created</th>
                                        <th className="px-4 py-3 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {campaigns.map(c => (
                                        <tr key={c.id} className="border-t hover:bg-gray-50">
                                            <td className="px-4 py-3 font-medium">{c.name}</td>
                                            <td className="px-4 py-3 text-sm text-gray-500">{c.template_name || 'Text'}</td>
                                            <td className="px-4 py-3">{statusBadge(c.status)}</td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-24 bg-gray-200 rounded-full h-2">
                                                        <div className="bg-green-500 h-2 rounded-full" style={{ width: `${c.progress}%` }}></div>
                                                    </div>
                                                    <span className="text-xs text-gray-500">{c.progress}%</span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-sm">
                                                {c.sent_count} / {c.failed_count}
                                            </td>
                                            <td className="px-4 py-3 text-sm text-gray-500">{new Date(c.created_at).toLocaleDateString()}</td>
                                            <td className="px-4 py-3 text-right">
                                                <button onClick={() => goToDetail(c.id)} className="text-blue-600 hover:underline text-sm mr-2">View</button>
                                                {c.status === 'draft' && <button onClick={() => handleStart(c.id)} className="text-green-600 hover:underline text-sm mr-2">Start</button>}
                                                {c.status === 'completed' && <button onClick={() => downloadReport(c.id)} className="text-blue-600 hover:underline text-sm mr-2">Download</button>}
                                                {(c.status === 'draft' || c.status === 'completed' || c.status === 'failed') &&
                                                    <button onClick={() => handleDelete(c.id)} className="text-red-600 hover:underline text-sm">Delete</button>}
                                            </td>
                                        </tr>
                                    ))}
                                    {campaigns.length === 0 && (
                                        <tr><td colSpan="7" className="px-4 py-8 text-center text-gray-500">No campaigns yet. Create your first campaign!</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}

                {view === 'create' && (
                    <div className="max-w-3xl mx-auto">
                        <button onClick={() => setView('list')} className="text-blue-600 hover:underline text-sm mb-4 inline-block">&larr; Back to Campaigns</button>
                        <h1 className="text-2xl font-bold mb-6">Create Campaign</h1>

                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Campaign Name</label>
                                <input type="text" value={form.name} onChange={e => setForm({...form, name: e.target.value})}
                                    className="w-full p-2 border rounded-lg" placeholder="e.g. Black Friday Promotion" />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">WhatsApp Account</label>
                                <select value={form.waba_id} onChange={e => setForm({...form, waba_id: parseInt(e.target.value)})}
                                    className="w-full p-2 border rounded-lg">
                                    <option value="">Select account...</option>
                                    {wabas.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Template (optional)</label>
                                <div className="flex gap-2">
                                    <select value={form.template_id} onChange={e => setForm({...form, template_id: e.target.value ? parseInt(e.target.value) : ''})}
                                        className="flex-1 p-2 border rounded-lg">
                                        <option value="">No template (send plain text)</option>
                                        {templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                                    </select>
                                    <a href="/templates" target="_blank"
                                        className="px-3 py-2 border rounded-lg hover:bg-gray-50 text-sm whitespace-nowrap flex items-center">
                                        + Create New
                                    </a>
                                </div>
                            </div>

                            {!form.template_id && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Message Body</label>
                                    <p className="text-xs text-gray-500 mb-1">Use {"{{variable_name}}"} to insert contact data</p>
                                    <textarea value={form.message_body} onChange={e => setForm({...form, message_body: e.target.value})}
                                        className="w-full p-2 border rounded-lg" rows={4} placeholder="Hi {{name}}, your order #{{order_id}} is ready!" />
                                </div>
                            )}

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Interval Between Messages (seconds)</label>
                                <input type="number" min={1} max={60} value={form.interval_seconds}
                                    onChange={e => setForm({...form, interval_seconds: parseInt(e.target.value) || 3})}
                                    className="w-32 p-2 border rounded-lg" />
                                <p className="text-xs text-gray-500 mt-1">Higher values reduce risk of rate-limiting</p>
                            </div>

                            <div>
                                <div className="flex justify-between items-center mb-2">
                                    <label className="block text-sm font-medium text-gray-700">Contacts</label>
                                    <button onClick={() => setShowImportModal(true)}
                                        className="text-sm text-blue-600 hover:underline">Import from Excel/CSV</button>
                                </div>
                                {importResult && (
                                    <div className="bg-green-50 border border-green-200 p-3 rounded-lg mb-3 text-sm text-green-700">
                                        Imported {importResult.total} contacts. Columns: {importResult.variable_columns.join(', ')}
                                    </div>
                                )}
                                {form.contacts.length > 0 ? (
                                    <div className="border rounded-lg max-h-40 overflow-auto">
                                        <table className="w-full text-sm">
                                            <thead className="bg-gray-50">
                                                <tr>
                                                    <th className="px-3 py-2 text-left">#</th>
                                                    <th className="px-3 py-2 text-left">Phone</th>
                                                    <th className="px-3 py-2 text-left">Variables</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {form.contacts.slice(0, 100).map((c, i) => (
                                                    <tr key={i} className="border-t">
                                                        <td className="px-3 py-2 text-gray-500">{i + 1}</td>
                                                        <td className="px-3 py-2">{c.phone}</td>
                                                        <td className="px-3 py-2 text-xs text-gray-500">{Object.keys(c.variables || {}).join(', ') || '-'}</td>
                                                    </tr>
                                                ))}
                                                {form.contacts.length > 100 && (
                                                    <tr><td colSpan="3" className="px-3 py-2 text-gray-400 text-center">...and {form.contacts.length - 100} more</td></tr>
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                ) : (
                                    <p className="text-sm text-gray-400">No contacts added. Import from Excel or add manually.</p>
                                )}
                                <p className="text-xs text-gray-500 mt-1">Total: {form.contacts.length} contacts</p>
                            </div>

                            <button onClick={handleCreate} disabled={loading || !form.name || form.contacts.length === 0}
                                className="w-full py-3 bg-green-500 text-white font-medium rounded-lg hover:bg-green-600 disabled:opacity-50">
                                {loading ? 'Creating...' : `Create Campaign (${form.contacts.length} recipients)`}
                            </button>
                        </div>
                    </div>
                )}

                {view === 'detail' && currentCampaign && (
                    <div>
                        <button onClick={() => { setView('list'); if (pollInterval) clearInterval(pollInterval); }}
                            className="text-blue-600 hover:underline text-sm mb-4 inline-block">&larr; Back to Campaigns</button>

                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                            <div className="lg:col-span-2">
                                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                                    <div className="flex justify-between items-start mb-4">
                                        <div>
                                            <h1 className="text-xl font-bold">{currentCampaign.name}</h1>
                                            <div className="flex items-center gap-2 mt-1">
                                                {statusBadge(currentCampaign.status)}
                                                <span className="text-sm text-gray-500">{currentCampaign.total_recipients} recipients</span>
                                            </div>
                                        </div>
                                        <div className="flex gap-2">
                                            {currentCampaign.status === 'running' &&
                                                <button onClick={() => handlePause(currentCampaign.id)}
                                                    className="px-3 py-2 bg-yellow-500 text-white rounded text-sm hover:bg-yellow-600">Pause</button>}
                                            {currentCampaign.status === 'draft' &&
                                                <button onClick={() => handleStart(currentCampaign.id)}
                                                    className="px-3 py-2 bg-green-500 text-white rounded text-sm hover:bg-green-600">Start</button>}
                                            {currentCampaign.status === 'completed' &&
                                                <button onClick={() => downloadReport(currentCampaign.id)}
                                                    className="px-3 py-2 bg-blue-500 text-white rounded text-sm hover:bg-blue-600">Download Report</button>}
                                        </div>
                                    </div>

                                    <div className="mb-6">
                                        <div className="flex justify-between text-sm text-gray-500 mb-1">
                                            <span>{currentCampaign.progress}% complete</span>
                                            <span>{currentCampaign.sent_count + currentCampaign.failed_count} / {currentCampaign.total_recipients}</span>
                                        </div>
                                        <div className="w-full bg-gray-200 rounded-full h-3">
                                            <div className="bg-green-500 h-3 rounded-full transition-all" style={{ width: `${currentCampaign.progress}%` }}></div>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-4 gap-4 mb-6">
                                        <div className="bg-blue-50 p-3 rounded-lg text-center">
                                            <p className="text-2xl font-bold text-blue-600">{currentCampaign.sent_count}</p>
                                            <p className="text-xs text-blue-600">Sent</p>
                                        </div>
                                        <div className="bg-green-50 p-3 rounded-lg text-center">
                                            <p className="text-2xl font-bold text-green-600">{currentCampaign.delivered_count}</p>
                                            <p className="text-xs text-green-600">Delivered</p>
                                        </div>
                                        <div className="bg-purple-50 p-3 rounded-lg text-center">
                                            <p className="text-2xl font-bold text-purple-600">{currentCampaign.read_count}</p>
                                            <p className="text-xs text-purple-600">Read</p>
                                        </div>
                                        <div className="bg-red-50 p-3 rounded-lg text-center">
                                            <p className="text-2xl font-bold text-red-600">{currentCampaign.failed_count}</p>
                                            <p className="text-xs text-red-600">Failed</p>
                                        </div>
                                    </div>

                                    <div className="border rounded-lg overflow-hidden">
                                        <table className="w-full text-sm">
                                            <thead className="bg-gray-50">
                                                <tr>
                                                    <th className="px-3 py-2 text-left">Phone</th>
                                                    <th className="px-3 py-2 text-left">Status</th>
                                                    <th className="px-3 py-2 text-left">Sent</th>
                                                    <th className="px-3 py-2 text-left">Delivered</th>
                                                    <th className="px-3 py-2 text-left">Read</th>
                                                    <th className="px-3 py-2 text-left">Error</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentCampaign.recipients?.slice(0, 100).map((r, i) => (
                                                    <tr key={r.id} className="border-t">
                                                        <td className="px-3 py-2">{r.phone}</td>
                                                        <td className="px-3 py-2">
                                                            <span className={`px-2 py-0.5 rounded text-xs ${
                                                                r.status === 'pending' ? 'bg-gray-100 text-gray-600' :
                                                                r.status === 'sent' ? 'bg-blue-100 text-blue-700' :
                                                                r.status === 'delivered' ? 'bg-green-100 text-green-700' :
                                                                r.status === 'read' ? 'bg-purple-100 text-purple-700' :
                                                                'bg-red-100 text-red-700'
                                                            }`}>{r.status}</span>
                                                        </td>
                                                        <td className="px-3 py-2 text-xs text-gray-500">{r.sent_at ? new Date(r.sent_at).toLocaleTimeString() : '-'}</td>
                                                        <td className="px-3 py-2 text-xs text-gray-500">{r.delivered_at ? new Date(r.delivered_at).toLocaleTimeString() : '-'}</td>
                                                        <td className="px-3 py-2 text-xs text-gray-500">{r.read_at ? new Date(r.read_at).toLocaleTimeString() : '-'}</td>
                                                        <td className="px-3 py-2 text-xs text-red-500 max-w-[120px] truncate">{r.error || '-'}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 h-fit">
                                <h3 className="font-semibold mb-3">Campaign Info</h3>
                                <div className="space-y-2 text-sm">
                                    <div><span className="text-gray-500">Created by:</span> <span>{currentCampaign.created_by_name}</span></div>
                                    <div><span className="text-gray-500">Template:</span> <span>{currentCampaign.template?.name || 'Plain text'}</span></div>
                                    <div><span className="text-gray-500">Interval:</span> <span>{currentCampaign.interval_seconds}s</span></div>
                                    <div><span className="text-gray-500">Started:</span> <span>{currentCampaign.started_at ? new Date(currentCampaign.started_at).toLocaleString() : 'Not started'}</span></div>
                                    <div><span className="text-gray-500">Completed:</span> <span>{currentCampaign.completed_at ? new Date(currentCampaign.completed_at).toLocaleString() : '-'}</span></div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {showImportModal && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                        <div className="bg-white p-6 rounded-lg w-full max-w-md">
                            <h3 className="text-lg font-bold mb-4">Import Contacts</h3>
                            <p className="text-sm text-gray-600 mb-4">
                                Upload an Excel (.xlsx) or CSV file. First column should be <strong>phone</strong>.
                                Other columns (name, email, custom variables) will be mapped automatically.
                            </p>
                            <input type="file" accept=".xlsx,.xls,.csv" onChange={e => setImportFile(e.target.files[0])}
                                className="w-full mb-4" />
                            <div className="flex gap-2">
                                <button onClick={() => setShowImportModal(false)}
                                    className="flex-1 px-4 py-2 border rounded">Cancel</button>
                                <button onClick={handleImport} disabled={loading || !importFile}
                                    className="flex-1 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50">
                                    {loading ? 'Importing...' : 'Import'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
