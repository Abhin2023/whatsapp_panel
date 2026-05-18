import { useEffect, useRef } from 'react';

export default function MessageThread({ messages, loading, customerName }) {
    const bottomRef = useRef(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    if (loading) {
        return (
            <div className="flex-1 flex items-center justify-center bg-gray-50">
                <p className="text-gray-400">Loading messages...</p>
            </div>
        );
    }

    if (!customerName) {
        return (
            <div className="flex-1 flex items-center justify-center bg-gray-50">
                <div className="text-center">
                    <div className="text-5xl mb-4">💬</div>
                    <p className="text-gray-500">Select a conversation to start chatting</p>
                </div>
            </div>
        );
    }

    return (
        <div className="flex-1 overflow-y-auto bg-gray-50 p-4 space-y-3">
            {messages.length === 0 && (
                <div className="text-center text-gray-400 py-8">No messages yet</div>
            )}
            {messages.map((msg) => (
                <div key={msg.id} className={`flex ${msg.is_incoming ? 'justify-start' : 'justify-end'}`}>
                    <div
                        className={`max-w-[70%] rounded-2xl px-4 py-2.5 shadow-sm ${
                            msg.is_incoming
                                ? 'bg-white rounded-bl-sm'
                                : 'bg-green-500 text-white rounded-br-sm'
                        }`}
                    >
                        {msg.type === 'text' || msg.type === 'template' ? (
                            <p className="text-sm whitespace-pre-wrap break-words">{msg.body}</p>
                        ) : msg.type === 'image' ? (
                            <div>
                                {msg.media_url && <img src={msg.media_url} alt="" className="max-w-full rounded-lg" />}
                                {msg.body && <p className="text-sm mt-1">{msg.body}</p>}
                            </div>
                        ) : (
                            <p className="text-sm">{msg.body || `[${msg.type}]`}</p>
                        )}
                        <p className={`text-[10px] mt-1 ${msg.is_incoming ? 'text-gray-400' : 'text-green-100'}`}>
                            {msg.sent_at ? new Date(msg.sent_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                            {!msg.is_incoming && (
                                <span className="ml-1">
                                    {msg.status === 'sent' ? '✓' : msg.status === 'delivered' ? '✓✓' : msg.status === 'read' ? '✓✓' : ''}
                                </span>
                            )}
                        </p>
                    </div>
                </div>
            ))}
            <div ref={bottomRef} />
        </div>
    );
}
