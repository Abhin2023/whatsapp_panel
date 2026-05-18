import { useState } from 'react';

const HEADER_FORMATS = [
    { value: 'NONE', label: 'None' },
    { value: 'TEXT', label: 'Text' },
    { value: 'IMAGE', label: 'Image' },
    { value: 'DOCUMENT', label: 'Document' },
    { value: 'VIDEO', label: 'Video' },
];

const CATEGORIES = ['UTILITY', 'MARKETING', 'AUTHENTICATION'];

const BUTTON_TYPES = [
    { value: 'QUICK_REPLY', label: 'Quick Reply' },
    { value: 'URL', label: 'URL' },
    { value: 'PHONE_NUMBER', label: 'Call Phone' },
];

export default function CreateTemplateModal({ onClose, onCreated, wabaId }) {
    const [step, setStep] = useState(1);
    const [form, setForm] = useState({
        name: '',
        category: 'UTILITY',
        language: 'en',
        header_format: 'NONE',
        header: '',
        header_is_handle: false,
        footer: '',
        buttons: [],
    });
    const [submitting, setSubmitting] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState('');

    const update = (key, val) => setForm(f => ({ ...f, [key]: val }));

    const handleUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploading(true);
        setError('');
        try {
            const fd = new FormData();
            fd.append('file', file);
            const resp = await fetch(`/api/whatsapp/templates/upload-media/${wabaId}`, {
                method: 'POST',
                headers: { 'X-CSRF-TOKEN': document.querySelector('meta[name=csrf-token]')?.content },
                body: fd,
            });
            const data = await resp.json();
            if (data.success) {
                setForm(f => ({ ...f, header: data.id, header_is_handle: true }));
            } else {
                setError(data.error?.message || data.error || 'Upload failed');
            }
        } catch {
            setError('Upload failed');
        }
        setUploading(false);
        e.target.value = '';
    };

    const addButton = () => {
        if (form.buttons.length >= 3) return;
        setForm(f => ({ ...f, buttons: [...f.buttons, { type: 'QUICK_REPLY', text: '', url: '', phone_number: '' }] }));
    };

    const updateButton = (i, key, val) => {
        const btns = [...form.buttons];
        btns[i] = { ...btns[i], [key]: val };
        setForm(f => ({ ...f, buttons: btns }));
    };

    const removeButton = (i) => {
        setForm(f => ({ ...f, buttons: f.buttons.filter((_, idx) => idx !== i) }));
    };

    const validate = () => {
        if (!form.name.trim()) return 'Template name is required';
        if (!form.body.trim()) return 'Body text is required';
        if (form.header_format !== 'NONE' && !form.header.trim()) return 'Header content is required';
        return null;
    };

    const handleSubmit = async () => {
        const err = validate();
        if (err) { setError(err); return; }
        setSubmitting(true);
        setError('');

        const payload = {
            name: form.name,
            category: form.category,
            language: form.language,
            body: form.body,
            header_format: form.header_format,
            header: form.header || undefined,
            header_is_handle: form.header_is_handle || undefined,
            footer: form.footer || undefined,
            buttons: form.buttons.filter(b => b.text.trim()).map(b => ({
                type: b.type,
                text: b.text,
                ...(b.type === 'URL' && b.url ? { url: b.url } : {}),
                ...(b.type === 'PHONE_NUMBER' && b.phone_number ? { phone_number: b.phone_number } : {}),
            })),
        };

        try {
            const resp = await fetch(`/api/whatsapp/templates/${wabaId}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': document.querySelector('meta[name=csrf-token]')?.content },
                body: JSON.stringify(payload),
            });
            const data = await resp.json();
            if (data.success) {
                onCreated();
                onClose();
            } else {
                setError(data.error?.error_user_msg || data.error?.message || data.error || 'Failed to create template');
            }
        } catch (e) {
            setError('Network error');
        }
        setSubmitting(false);
    };

    const insertVar = () => {
        const count = (form.body.match(/\{\{(\d+)\}\}/g) || []).length;
        setForm(f => ({ ...f, body: f.body + `{{${count + 1}}}` }));
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
            <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl" onClick={e => e.stopPropagation()}>
                <div className="flex items-center justify-between p-5 border-b border-gray-200">
                    <h2 className="text-lg font-bold text-gray-900">Create WhatsApp Template</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
                </div>

                <div className="flex-1 overflow-y-auto p-5 space-y-4">
                    {error && (
                        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">{error}</div>
                    )}

                    <div className="flex gap-2 mb-4">
                        {['Details', 'Content', 'Buttons'].map((s, i) => (
                            <div key={s} className={`flex-1 text-center py-2 rounded-lg text-sm font-medium ${step === i + 1 ? 'bg-green-500 text-white' : 'bg-gray-100 text-gray-500'}`}>
                                {i + 1}. {s}
                            </div>
                        ))}
                    </div>

                    {step === 1 && (
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Template Name</label>
                                <input type="text" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                                    value={form.name} onChange={e => update('name', e.target.value.toLowerCase().replace(/\s+/g, '_'))} placeholder="order_confirmation" />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                                    <select className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                                        value={form.category} onChange={e => update('category', e.target.value)}>
                                        {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Language</label>
                                    <select className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                                        value={form.language} onChange={e => update('language', e.target.value)}>
                                        <option value="en">English</option>
                                        <option value="en_US">English (US)</option>
                                        <option value="en_GB">English (UK)</option>
                                        <option value="es">Spanish</option>
                                        <option value="fr">French</option>
                                        <option value="de">German</option>
                                        <option value="pt_BR">Portuguese (BR)</option>
                                        <option value="ar">Arabic</option>
                                        <option value="hi">Hindi</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Header Format</label>
                                <select className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                                    value={form.header_format} onChange={e => update('header_format', e.target.value)}>
                                    {HEADER_FORMATS.map(h => <option key={h.value} value={h.value}>{h.label}</option>)}
                                </select>
                            </div>
                            {form.header_format !== 'NONE' && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        {form.header_format === 'TEXT' ? 'Header Text' : `${form.header_format} URL or File`}
                                    </label>
                                    {form.header_format === 'TEXT' ? (
                                        <input type="text"
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                                            value={form.header} onChange={e => update('header', e.target.value)}
                                            placeholder="Header text here..." />
                                    ) : (
                                        <div className="space-y-2">
                                            <input type="url"
                                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                                                value={form.header_is_handle ? '' : form.header}
                                                onChange={e => { update('header', e.target.value); update('header_is_handle', false); }}
                                                placeholder="https://example.com/image.jpg"
                                                disabled={form.header_is_handle} />
                                            <div className="flex items-center gap-2">
                                                <span className="text-xs text-gray-400">or</span>
                                                <label className={`px-3 py-1.5 border border-gray-300 rounded-lg text-sm cursor-pointer hover:bg-gray-50 ${uploading ? 'opacity-50 pointer-events-none' : ''}`}>
                                                    {uploading ? 'Uploading...' : 'Upload File'}
                                                    <input type="file" accept={form.header_format === 'IMAGE' ? 'image/*' : form.header_format === 'VIDEO' ? 'video/*' : '.pdf,.doc,.docx'}
                                                        onChange={handleUpload} className="hidden" disabled={uploading} />
                                                </label>
                                                {form.header_is_handle && (
                                                    <span className="text-xs text-green-600">File uploaded ✓</span>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                            <div>
                                <div className="flex items-center justify-between mb-1">
                                    <label className="block text-sm font-medium text-gray-700">Body Text</label>
                                    <button onClick={insertVar} className="text-xs text-green-600 hover:text-green-700 font-medium">+ Insert Variable</button>
                                </div>
                                <textarea className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
                                    rows={4} value={form.body} onChange={e => update('body', e.target.value)}
                                    placeholder="Your order {{1}} has been confirmed! Thank you {{2}}." />
                                <p className="text-xs text-gray-400 mt-1">Use {'{{1}}'}, {'{{2}}'} etc. for variables</p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Footer (optional)</label>
                                <input type="text" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                                    value={form.footer} onChange={e => update('footer', e.target.value)} placeholder="Reply STOP to opt out" maxLength={60} />
                            </div>
                        </div>
                    )}

                    {step === 3 && (
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <label className="block text-sm font-medium text-gray-700">Buttons (max 3)</label>
                                {form.buttons.length < 3 && (
                                    <button onClick={addButton} className="text-xs text-green-600 hover:text-green-700 font-medium">+ Add Button</button>
                                )}
                            </div>
                            {form.buttons.length === 0 && (
                                <p className="text-sm text-gray-400">No buttons added. Templates can be created without buttons.</p>
                            )}
                            {form.buttons.map((btn, i) => (
                                <div key={i} className="p-4 border border-gray-200 rounded-xl space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm font-medium text-gray-700">Button {i + 1}</span>
                                        <button onClick={() => removeButton(i)} className="text-red-500 hover:text-red-600 text-sm">Remove</button>
                                    </div>
                                    <div>
                                        <label className="text-xs text-gray-500">Type</label>
                                        <select className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                                            value={btn.type} onChange={e => updateButton(i, 'type', e.target.value)}>
                                            {BUTTON_TYPES.map(bt => <option key={bt.value} value={bt.value}>{bt.label}</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="text-xs text-gray-500">Button Text</label>
                                        <input type="text" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                                            value={btn.text} onChange={e => updateButton(i, 'text', e.target.value)} placeholder="Yes, I'm in!" maxLength={25} />
                                    </div>
                                    {btn.type === 'URL' && (
                                        <div>
                                            <label className="text-xs text-gray-500">URL</label>
                                            <input type="url" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                                                value={btn.url} onChange={e => updateButton(i, 'url', e.target.value)} placeholder="https://example.com" />
                                        </div>
                                    )}
                                    {btn.type === 'PHONE_NUMBER' && (
                                        <div>
                                            <label className="text-xs text-gray-500">Phone Number</label>
                                            <input type="tel" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                                                value={btn.phone_number} onChange={e => updateButton(i, 'phone_number', e.target.value)} placeholder="+1234567890" />
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="p-5 border-t border-gray-200 flex justify-between">
                    <div>
                        {step > 1 && (
                            <button onClick={() => { setStep(s => s - 1); setError(''); }} className="px-4 py-2 text-gray-600 hover:text-gray-800 text-sm font-medium">
                                Back
                            </button>
                        )}
                    </div>
                    <div className="flex gap-2">
                        <button onClick={onClose} className="px-4 py-2 text-gray-500 hover:text-gray-700 text-sm">Cancel</button>
                        {step < 3 ? (
                            <button onClick={() => setStep(s => s + 1)} className="px-6 py-2 bg-green-500 text-white rounded-lg text-sm font-medium hover:bg-green-600 transition">
                                Next
                            </button>
                        ) : (
                            <button onClick={handleSubmit} disabled={submitting}
                                className="px-6 py-2 bg-green-500 text-white rounded-lg text-sm font-medium hover:bg-green-600 transition disabled:opacity-50">
                                {submitting ? 'Creating...' : 'Create Template'}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
