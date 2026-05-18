import { useState } from 'react';

export default function MessageInput({ canText, onSendText, onSendTemplate, templates }) {
    const [text, setText] = useState('');
    const [showTemplatePicker, setShowTemplatePicker] = useState(false);

    const handleSend = () => {
        if (!text.trim()) return;
        onSendText(text.trim());
        setText('');
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    if (!canText && !showTemplatePicker) {
        return (
            <div className="border-t border-gray-200 p-3 bg-white">
                <div className="flex gap-2">
                    <button
                        onClick={() => setShowTemplatePicker(true)}
                        className="flex-1 py-2.5 px-4 bg-amber-50 border border-amber-200 text-amber-700 rounded-lg text-sm font-medium hover:bg-amber-100 transition"
                    >
                        📝 Send Template Message (24h window closed)
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="border-t border-gray-200 p-3 bg-white">
            {showTemplatePicker ? (
                <div className="space-y-2">
                    <select
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                        defaultValue=""
                    >
                        <option value="" disabled>Select a template...</option>
                        {templates.map(t => (
                            <option key={t.id} value={t.id}>{t.name} ({t.category})</option>
                        ))}
                    </select>
                    <div className="flex gap-2">
                        <button
                            onClick={() => onSendTemplate()}
                            className="flex-1 py-2 bg-green-500 text-white rounded-lg text-sm font-medium hover:bg-green-600 transition"
                        >
                            Send Template
                        </button>
                        <button
                            onClick={() => setShowTemplatePicker(false)}
                            className="py-2 px-4 text-gray-500 hover:text-gray-700 text-sm"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            ) : (
                <div className="flex gap-2 items-end">
                    <button
                        onClick={() => setShowTemplatePicker(true)}
                        className="p-2 text-gray-400 hover:text-gray-600 transition shrink-0"
                        title="Send template"
                    >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                    </button>
                    <div className="flex-1 relative">
                        <textarea
                            value={text}
                            onChange={e => setText(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder="Type a message..."
                            rows={1}
                            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
                            style={{ minHeight: '42px', maxHeight: '120px' }}
                        />
                    </div>
                    <button
                        onClick={handleSend}
                        disabled={!text.trim()}
                        className="p-2.5 bg-green-500 text-white rounded-full hover:bg-green-600 transition disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                        </svg>
                    </button>
                </div>
            )}
        </div>
    );
}
