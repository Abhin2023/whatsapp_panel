import { useState } from 'react';

export default function ConversationList({ conversations, selectedId, onSelect, loading }) {
    const [search, setSearch] = useState('');
    const [unreadOnly, setUnreadOnly] = useState(false);

    const filtered = conversations
        .filter(c => !unreadOnly || c.unread_count > 0)
        .filter(c =>
            (c.customer_name || '').toLowerCase().includes(search.toLowerCase()) ||
            c.customer_phone.includes(search)
        );

    const totalUnread = conversations.reduce((sum, c) =>
        sum + (c.id === selectedId ? 0 : (c.unread_count || 0)), 0
    );

    return (
        <div className="flex flex-col h-full border-r border-gray-200">
            <div className="p-3 border-b border-gray-200 space-y-2">
                <div className="flex items-center gap-2">
                    <input
                        type="text"
                        placeholder="Search conversations..."
                        className="flex-1 px-3 py-2 bg-gray-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                    />
                    <button
                        onClick={() => setUnreadOnly(v => !v)}
                        className={`shrink-0 px-2.5 py-2 rounded-lg text-xs font-medium transition ${
                            unreadOnly
                                ? 'bg-green-500 text-white shadow-sm'
                                : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                        }`}
                        title="Show unread only"
                    >
                        <span className="flex items-center gap-1">
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.405L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                            </svg>
                            {totalUnread > 0 && (
                                <span className="tabular-nums">{totalUnread}</span>
                            )}
                        </span>
                    </button>
                </div>
            </div>
            <div className="flex-1 overflow-y-auto">
                {loading ? (
                    <div className="p-4 text-center text-gray-400 text-sm">Loading...</div>
                ) : filtered.length === 0 ? (
                    <div className="p-4 text-center text-gray-400 text-sm">No conversations</div>
                ) : filtered.map(conv => (
                    <div
                        key={conv.id}
                        onClick={() => onSelect(conv.id)}
                        className={`flex items-center gap-3 px-4 py-3 cursor-pointer border-b border-gray-100 hover:bg-gray-50 transition ${
                            selectedId === conv.id ? 'bg-green-50 border-l-4 border-l-green-500' : ''
                        }`}
                    >
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center text-white font-bold text-lg shrink-0">
                            {(conv.customer_name || conv.customer_phone).charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-baseline">
                                <p className="font-semibold text-gray-900 truncate">
                                    {conv.customer_name || conv.customer_phone}
                                </p>
                                <p className="text-xs text-gray-400 shrink-0 ml-2">
                                    {conv.last_message_at ? new Date(conv.last_message_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                                </p>
                            </div>
                            <p className="text-sm text-gray-500 truncate">{conv.last_message || 'No messages'}</p>
                            <div className="flex items-center gap-2 mt-1">
                                {conv.unread_count > 0 && conv.id !== selectedId && (
                                    <span className="bg-green-500 text-white text-xs px-2 py-0.5 rounded-full">{conv.unread_count}</span>
                                )}
                                {conv.can_text ? (
                                    <span className="text-[10px] text-green-600 font-medium">Free text</span>
                                ) : (
                                    <span className="text-[10px] text-amber-600 font-medium">Template only</span>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
