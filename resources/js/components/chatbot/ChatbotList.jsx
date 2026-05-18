import { useState } from 'react';

export default function ChatbotList({
    chatbots,
    wabas,
    onCreateNew,
    onEdit,
    onActivate,
    onDeactivate,
    onDelete,
    onExport,
    onImport,
    loading,
}) {
    const [showCreate, setShowCreate] = useState(false);
    const [newBotName, setNewBotName] = useState('');
    const [newBotWaba, setNewBotWaba] = useState(wabas[0]?.id || '');

    const [creating, setCreating] = useState(false);
    const [importing, setImporting] = useState(false);

    const handleCreate = async () => {
        if (!newBotName.trim() || !newBotWaba) return;
        setCreating(true);
        try {
            const res = await fetch('/api/whatsapp/chatbots', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.content },
                body: JSON.stringify({
                    name: newBotName.trim(),
                    whatsapp_business_account_id: parseInt(newBotWaba),
                }),
            });
            const data = await res.json();
            if (data.success) {
                setShowCreate(false);
                setNewBotName('');
                onCreateNew(data.chatbot);
            } else {
                alert(data.error || 'Failed to create chatbot');
            }
        } finally {
            setCreating(false);
        }
    };

    const handleImportFile = async (event) => {
        const file = event.target.files?.[0];
        if (!file || !newBotWaba) return;

        const formData = new FormData();
        formData.append('file', file);
        formData.append('whatsapp_business_account_id', newBotWaba);

        setImporting(true);
        try {
            const res = await fetch('/api/whatsapp/chatbots/import', {
                method: 'POST',
                headers: { 'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.content },
                body: formData,
            });
            const data = await res.json();
            if (data.success) {
                setShowCreate(false);
                onCreateNew(data.chatbot);
            } else {
                alert(data.error || 'Import failed');
            }
        } finally {
            setImporting(false);
            event.target.value = '';
        }
    };

    const handleExportClick = async (id) => {
        try {
            const res = await fetch(`/api/whatsapp/chatbots/${id}/export`, {
                headers: { 'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.content },
            });
            const data = await res.json();
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${data.name || 'chatbot'}.json`;
            a.click();
            URL.revokeObjectURL(url);
        } catch (err) {
            alert('Export failed');
        }
    };

    if (chatbots.length === 0 && !showCreate) {
        return (
            <div className="flex flex-col items-center justify-center py-20">
                <div className="text-6xl mb-4">🤖</div>
                <h2 className="text-xl font-bold text-gray-800 mb-2">No Chatbots Yet</h2>
                <p className="text-gray-500 mb-6">Create your first chatbot to automate conversations</p>
                <div className="flex gap-3">
                    <button
                        onClick={() => setShowCreate(true)}
                        className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 shadow-lg shadow-blue-500/25 font-medium"
                    >
                        + Create Your First Chatbot
                    </button>
                    <label className="px-6 py-2.5 bg-white border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 font-medium cursor-pointer">
                        📂 Upload JSON
                        <input
                            type="file"
                            accept=".json"
                            onChange={(e) => {
                                const waba = wabas[0]?.id;
                                if (waba) {
                                    setNewBotWaba(waba);
                                    handleImportFile(e);
                                }
                            }}
                            className="hidden"
                        />
                    </label>
                </div>
            </div>
        );
    }

    return (
        <div>
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800">Chatbots</h1>
                    <p className="text-sm text-gray-500">Create and manage your chatbot flows</p>
                </div>
                <button
                    onClick={() => setShowCreate(!showCreate)}
                    className="px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 shadow-lg shadow-blue-500/25 font-medium text-sm"
                >
                    + New Chatbot
                </button>
            </div>

            {showCreate && (
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl p-6 mb-6">
                    <h3 className="font-bold text-gray-800 mb-4">Create New Chatbot</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-600 mb-1">Bot Name</label>
                            <input
                                type="text"
                                value={newBotName}
                                onChange={(e) => setNewBotName(e.target.value)}
                                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
                                placeholder="e.g., Support Bot"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-600 mb-1">WhatsApp Account</label>
                            <select
                                value={newBotWaba}
                                onChange={(e) => setNewBotWaba(e.target.value)}
                                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
                            >
                                {wabas.map((w) => (
                                    <option key={w.id} value={w.id}>{w.name}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <button
                            onClick={handleCreate}
                            disabled={creating || !newBotName.trim()}
                            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm disabled:opacity-50"
                        >
                            {creating ? 'Creating...' : 'Create Bot'}
                        </button>
                        <label className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 text-sm cursor-pointer">
                            📂 Upload JSON
                            <input
                                type="file"
                                accept=".json"
                                onChange={handleImportFile}
                                className="hidden"
                            />
                        </label>
                        <button
                            onClick={() => setShowCreate(false)}
                            className="px-4 py-2 text-gray-500 hover:text-gray-700 text-sm"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            )}

            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                <table className="w-full">
                    <thead>
                        <tr className="bg-gray-50 border-b border-gray-200">
                            <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Name</th>
                            <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Keywords</th>
                            <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">WABA</th>
                            <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Status</th>
                            <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Created</th>
                            <th className="text-right px-6 py-3 text-xs font-medium text-gray-500 uppercase">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {chatbots.map((bot) => (
                            <tr key={bot.id} className="hover:bg-gray-50 transition-colors">
                                <td className="px-6 py-4">
                                    <button
                                        onClick={() => onEdit(bot.id)}
                                        className="font-medium text-gray-800 hover:text-blue-600"
                                    >
                                        {bot.name}
                                    </button>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex flex-wrap gap-1">
                                        {(bot.keywords || []).slice(0, 3).map((kw, i) => (
                                            <span key={i} className="bg-gray-100 text-gray-600 text-xs px-2 py-0.5 rounded-full">{kw}</span>
                                        ))}
                                        {(bot.keywords || []).length > 3 && (
                                            <span className="text-xs text-gray-400">+{bot.keywords.length - 3}</span>
                                        )}
                                    </div>
                                </td>
                                <td className="px-6 py-4 text-sm text-gray-600">{bot.waba_name}</td>
                                <td className="px-6 py-4">
                                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                        bot.status === 'active' ? 'bg-green-100 text-green-800' :
                                        bot.status === 'inactive' ? 'bg-red-100 text-red-800' :
                                        'bg-gray-100 text-gray-600'
                                    }`}>
                                        {bot.status}
                                    </span>
                                </td>
                                <td className="px-6 py-4 text-sm text-gray-500">{bot.created_at}</td>
                                <td className="px-6 py-4 text-right">
                                    <div className="flex items-center justify-end gap-2">
                                        <button
                                            onClick={() => onEdit(bot.id)}
                                            className="px-3 py-1 text-xs bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200"
                                        >
                                            Edit
                                        </button>
                                        {bot.status === 'active' ? (
                                            <button
                                                onClick={() => onDeactivate(bot.id)}
                                                className="px-3 py-1 text-xs bg-red-100 text-red-700 rounded-lg hover:bg-red-200"
                                            >
                                                Deactivate
                                            </button>
                                        ) : bot.status === 'draft' || bot.status === 'inactive' ? (
                                            <button
                                                onClick={() => onActivate(bot.id)}
                                                className="px-3 py-1 text-xs bg-green-100 text-green-700 rounded-lg hover:bg-green-200"
                                            >
                                                Activate
                                            </button>
                                        ) : null}
                                        <button
                                            onClick={() => handleExportClick(bot.id)}
                                            className="p-1.5 text-gray-400 hover:text-gray-600"
                                            title="Download JSON"
                                        >
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                            </svg>
                                        </button>
                                        <button
                                            onClick={() => {
                                                if (confirm('Delete this chatbot?')) onDelete(bot.id);
                                            }}
                                            className="p-1.5 text-red-400 hover:text-red-600"
                                            title="Delete"
                                        >
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                            </svg>
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
