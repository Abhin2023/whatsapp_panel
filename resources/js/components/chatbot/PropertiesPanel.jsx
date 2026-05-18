import { useState, useEffect } from 'react';

export default function PropertiesPanel({ node, onUpdate, onDelete, availableTemplates }) {
    const [data, setData] = useState(node?.data || {});

    useEffect(() => {
        setData(node?.data || {});
    }, [node]);

    if (!node) {
        return (
            <div className="w-80 bg-white border-l border-gray-200 flex items-center justify-center">
                <div className="text-center p-6">
                    <p className="text-3xl mb-2">👆</p>
                    <p className="text-sm text-gray-400">Select a node to edit its properties</p>
                </div>
            </div>
        );
    }

    const update = (key, value) => {
        const newData = { ...data, [key]: value };
        setData(newData);
        onUpdate(node.id, newData);
    };

    const addButton = () => {
        const buttons = [...(data.buttons || []), { id: `btn-${Date.now()}`, title: '', targetNodeId: '' }];
        update('buttons', buttons);
    };

    const updateButton = (index, key, value) => {
        const buttons = [...(data.buttons || [])];
        buttons[index] = { ...buttons[index], [key]: value };
        update('buttons', buttons);
    };

    const removeButton = (index) => {
        const buttons = (data.buttons || []).filter((_, i) => i !== index);
        update('buttons', buttons);
    };

    const renderField = (label, key, type = 'text', placeholder = '', opts = null) => {
        if (type === 'textarea') {
            return (
                <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
                    <textarea
                        value={data[key] || ''}
                        onChange={(e) => update(key, e.target.value)}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        rows={3}
                        placeholder={placeholder}
                    />
                </div>
            );
        }
        if (type === 'select') {
            return (
                <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
                    <select
                        value={data[key] || ''}
                        onChange={(e) => update(key, e.target.value)}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                        <option value="">{placeholder}</option>
                        {opts?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                </div>
            );
        }
        return (
            <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
                <input
                    type={type}
                    value={data[key] || ''}
                    onChange={(e) => update(key, e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder={placeholder}
                />
            </div>
        );
    };

    const renderProperties = () => {
        switch (node.type) {
            case 'keyword':
                return (
                    <div className="space-y-4">
                        <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">Match Type</label>
                            <select
                                value={data.matchType || 'exact'}
                                onChange={(e) => update('matchType', e.target.value)}
                                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            >
                                <option value="exact">Exact Match</option>
                                <option value="contains">Contains</option>
                            </select>
                            <p className="text-xs text-gray-400 mt-1">
                                {data.matchType === 'exact' ? 'Message must exactly match a keyword' : 'Message must contain the keyword anywhere'}
                            </p>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">Trigger Keywords</label>
                            <p className="text-xs text-gray-400 mb-2">One keyword per line. {data.matchType === 'exact' && 'Use * for wildcards (e.g., "help*")'}</p>
                            <textarea
                                value={(data.keywords || []).join('\n')}
                                onChange={(e) => update('keywords', e.target.value.split('\n').map((s) => s.trim()).filter(Boolean))}
                                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                rows={4}
                                placeholder={data.matchType === 'exact' ? "hi&#10;hello&#10;help*&#10;start" : "hi&#10;hello&#10;help"}
                            />
                        </div>
                    </div>
                );

            case 'text':
                return (
                    <div className="space-y-4">
                        {renderField('Message Text', 'message', 'textarea', 'Type your message here... Use {{variable}} for dynamic values')}
                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <label className="text-xs font-medium text-gray-600">Buttons</label>
                                <button
                                    onClick={addButton}
                                    disabled={data.buttons?.some(b => b.type === 'url')}
                                    className="text-xs bg-blue-500 text-white px-2 py-1 rounded hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    + Add Button
                                </button>
                            </div>
                            {(data.buttons || []).map((btn, i) => (
                                <div key={i} className="bg-gray-50 rounded-lg p-3 mb-2 border border-gray-200">
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="text-xs font-medium text-gray-500">Button {i + 1}</span>
                                        <button
                                            onClick={() => removeButton(i)}
                                            className="text-xs text-red-500 hover:text-red-700"
                                        >
                                            Remove
                                        </button>
                                    </div>
                                    <div className="space-y-2">
                                        <input
                                            type="text"
                                            value={btn.title || ''}
                                            onChange={(e) => updateButton(i, 'title', e.target.value)}
                                            className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm focus:ring-2 focus:ring-blue-500"
                                            placeholder="Button text (max 20 chars)"
                                            maxLength={20}
                                        />
                                        <select
                                            value={btn.type || 'reply'}
                                            onChange={(e) => {
                                                const newType = e.target.value;
                                                if (newType === 'url') {
                                                    const buttons = data.buttons || [];
                                                    update('buttons', buttons.map((b, j) =>
                                                        j === i ? { ...b, type: 'url', targetNodeId: '' } : b
                                                    ));
                                                } else {
                                                    updateButton(i, 'type', 'reply');
                                                }
                                            }}
                                            className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm focus:ring-2 focus:ring-blue-500"
                                        >
                                            <option value="reply">↩️ Reply (connect to card)</option>
                                            <option value="url">🔗 URL (ends flow)</option>
                                        </select>
                                        {btn.type === 'url' ? (
                                            <input
                                                type="text"
                                                value={btn.url || ''}
                                                onChange={(e) => updateButton(i, 'url', e.target.value)}
                                                className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm focus:ring-2 focus:ring-blue-500"
                                                placeholder="https://example.com"
                                            />
                                        ) : (
                                            <>
                                                <input
                                                    type="text"
                                                    value={btn.targetNodeId || ''}
                                                    onChange={(e) => updateButton(i, 'targetNodeId', e.target.value)}
                                                    className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm focus:ring-2 focus:ring-blue-500"
                                                    placeholder="Target node ID (auto-filled from edge)"
                                                />
                                                <p className="text-[10px] text-gray-400 mt-1">
                                                    Connect the orange handle on the node to auto-fill target node
                                                </p>
                                            </>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                        {renderField('Fallback Node ID', 'fallbackNodeId', 'text', "Node ID to go to if input doesn't match a button")}
                    </div>
                );

            case 'template':
                return (
                    <div className="space-y-4">
                        {renderField('Template Name', 'templateName', 'select', 'Select a template...',
                            (availableTemplates || []).map((t) => ({ value: t.name, label: t.name }))
                        )}
                    </div>
                );

            case 'condition':
                return (
                    <div className="space-y-4">
                        {renderField('Question to ask', 'question', 'text', 'e.g., Are you interested in our product?')}
                        {renderField('Operator', 'operator', 'select', 'Select operator...', [
                            { value: 'contains', label: 'Contains' },
                            { value: 'equals', label: 'Equals' },
                            { value: 'starts_with', label: 'Starts With' },
                            { value: 'not_equals', label: 'Not Equals' },
                        ])}
                        {renderField('Compare Value', 'value', 'text', 'e.g., yes')}
                    </div>
                );

            default:
                return <p className="text-sm text-gray-400">Unknown node type</p>;
        }
    };

    return (
        <div className="w-80 bg-white border-l border-gray-200 flex flex-col">
            <div className="p-4 border-b border-gray-100">
                <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <span className="text-lg">{node.type === 'keyword' ? '🔑' : node.type === 'text' ? '💬' : node.type === 'template' ? '📋' : '🔀'}</span>
                    <div>
                        <h3 className="font-bold text-gray-800 text-sm capitalize">{node.type} Node</h3>
                        <p className="text-xs text-gray-400 font-mono">{node.id?.substring(0, 12)}...</p>
                    </div>
                </div>
                <button
                    onClick={() => { if (confirm('Delete this node?')) onDelete?.(); }}
                    className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                    title="Delete node"
                >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                </button>
            </div>
            </div>
            <div className="p-4 space-y-4 overflow-y-auto flex-1">
                {renderProperties()}
            </div>
        </div>
    );
}
