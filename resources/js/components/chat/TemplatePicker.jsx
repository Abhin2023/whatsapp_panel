import { useState, useEffect } from 'react';

export default function TemplatePicker({ wabaId, onSend, onClose }) {
    const [templates, setTemplates] = useState([]);
    const [selected, setSelected] = useState(null);
    const [variables, setVariables] = useState({});
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!wabaId) return;
        setLoading(true);
        fetch(`/api/whatsapp/templates/${wabaId}`)
            .then(r => r.json())
            .then(data => {
                if (data.success) setTemplates(data.templates);
            })
            .catch(() => {})
            .finally(() => setLoading(false));
    }, [wabaId]);

    const extractVars = (body) => {
        const matches = body.match(/\{\{(\d+)\}\}/g) || [];
        return [...new Set(matches)];
    };

    const handleSelect = (tpl) => {
        setSelected(tpl);
        const vars = extractVars(tpl.body);
        const init = {};
        vars.forEach(v => { init[v] = ''; });
        setVariables(init);
    };

    const handleSend = () => {
        if (!selected) return;
        let body = selected.body;
        Object.entries(variables).forEach(([key, val]) => {
            body = body.replace(new RegExp(key.replace(/[{}]/g, '\\$&'), 'g'), val);
        });
        onSend({ templateId: selected.id, name: selected.name, body });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
            <div className="bg-white rounded-2xl w-full max-w-lg max-h-[80vh] flex flex-col shadow-2xl" onClick={e => e.stopPropagation()}>
                <div className="flex items-center justify-between p-5 border-b border-gray-200">
                    <h2 className="text-lg font-bold text-gray-900">Send Template Message</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
                </div>

                <div className="flex-1 overflow-y-auto p-5">
                    {!selected ? (
                        <div>
                            <p className="text-sm text-gray-500 mb-3">Select a template to send:</p>
                            {loading ? (
                                <p className="text-gray-400 text-sm">Loading templates...</p>
                            ) : templates.length === 0 ? (
                                <p className="text-gray-400 text-sm">No templates found. Sync templates from Settings.</p>
                            ) : (
                                <div className="space-y-2">
                                    {templates.map(t => (
                                        <div
                                            key={t.id}
                                            onClick={() => handleSelect(t)}
                                            className="p-3 border border-gray-200 rounded-xl cursor-pointer hover:border-green-500 hover:bg-green-50 transition"
                                        >
                                            <p className="font-semibold text-gray-900">{t.name}</p>
                                            <p className="text-xs text-gray-500">{t.category} &middot; {t.language}</p>
                                            <p className="text-sm text-gray-600 mt-1 truncate">{t.body}</p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <h3 className="font-bold text-gray-900">{selected.name}</h3>
                                <button onClick={() => setSelected(null)} className="text-sm text-green-600 hover:text-green-700">Change</button>
                            </div>
                            <div className="bg-gray-50 rounded-xl p-4">
                                <p className="text-xs text-gray-500 uppercase font-semibold mb-1">Preview</p>
                                <p className="text-sm text-gray-800 whitespace-pre-wrap">{selected.body}</p>
                            </div>
                            {extractVars(selected.body).length > 0 && (
                                <div>
                                    <p className="text-sm font-semibold text-gray-700 mb-2">Fill Variables:</p>
                                    <div className="space-y-2">
                                        {extractVars(selected.body).map(v => (
                                            <div key={v}>
                                                <label className="text-xs text-gray-500 block mb-1">{v.replace(/[{}]/g, '')}</label>
                                                <input
                                                    type="text"
                                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                                                    placeholder={`Value for ${v}`}
                                                    value={variables[v] || ''}
                                                    onChange={e => setVariables({ ...variables, [v]: e.target.value })}
                                                />
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                            <button
                                onClick={handleSend}
                                className="w-full py-3 bg-green-500 text-white font-semibold rounded-xl hover:bg-green-600 transition"
                            >
                                Send Template
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
