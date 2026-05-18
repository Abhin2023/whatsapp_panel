import { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ConversationList from '@/components/chat/ConversationList';
import MessageThread from '@/components/chat/MessageThread';
import MessageInput from '@/components/chat/MessageInput';
import TemplatePicker from '@/components/chat/TemplatePicker';
import usePageVisible from '@/hooks/usePageVisible';

export default function Chat() {
    const [wabas, setWabas] = useState([]);
    const [selectedWabaId, setSelectedWabaId] = useState(null);
    const [conversations, setConversations] = useState([]);
    const [selectedConvId, setSelectedConvId] = useState(null);
    const [messages, setMessages] = useState([]);
    const [templates, setTemplates] = useState([]);
    const [loadingConvs, setLoadingConvs] = useState(true);
    const [loadingMsgs, setLoadingMsgs] = useState(false);
    const [showTemplatePicker, setShowTemplatePicker] = useState(false);
    const [mobileView, setMobileView] = useState('list');
    const visible = usePageVisible();
    const initialLoadRef = useRef(true);
    const selectedConvIdRef = useRef(selectedConvId);

    useEffect(() => {
        const ac = new AbortController();
        fetch('/api/whatsapp/wabas', { signal: ac.signal })
            .then(r => r.json())
            .then(data => {
                if (data.success && data.wabas.length > 0) {
                    setWabas(data.wabas);
                    if (!selectedWabaId) setSelectedWabaId(data.wabas[0].id);
                }
            })
            .catch(() => {});
        return () => ac.abort();
    }, []);

    useEffect(() => {
        if (!selectedWabaId) return;
        const ac = new AbortController();
        setLoadingConvs(true);
        fetch(`/api/whatsapp/conversations/${selectedWabaId}`, { signal: ac.signal })
            .then(r => r.json())
            .then(data => {
                if (data.success) {
                    setConversations(data.conversations);
                    if (data.conversations.length > 0 && !selectedConvId) {
                        setSelectedConvId(data.conversations[0].id);
                    }
                }
            })
            .catch(() => {})
            .finally(() => setLoadingConvs(false));
        return () => ac.abort();
    }, [selectedWabaId]);

    useEffect(() => {
        if (!selectedConvId) return;
        const ac = new AbortController();
        setLoadingMsgs(true);
        fetch(`/api/whatsapp/messages/${selectedConvId}`, { signal: ac.signal })
            .then(r => r.json())
            .then(data => {
                if (data.success) setMessages(data.messages);
            })
            .catch(() => {})
            .finally(() => setLoadingMsgs(false));
        return () => ac.abort();
    }, [selectedConvId]);

    useEffect(() => {
        if (!selectedWabaId) return;
        const ac = new AbortController();
        fetch(`/api/whatsapp/templates/${selectedWabaId}`, { signal: ac.signal })
            .then(r => r.json())
            .then(data => {
                if (data.success) setTemplates(data.templates);
            })
            .catch(() => {});
        return () => ac.abort();
    }, [selectedWabaId]);

    const pollConversations = useCallback(() => {
        if (!selectedWabaId) return;
        fetch(`/api/whatsapp/conversations/${selectedWabaId}`)
            .then(r => r.json())
            .then(data => {
                if (!data.success) return;

                const activeConv = data.conversations.find(c => c.id === selectedConvIdRef.current);
                if (activeConv && activeConv.unread_count > 0) {
                    axios.post(`/api/whatsapp/conversations/${selectedConvIdRef.current}/read`)
                    .then(() => window.dispatchEvent(new CustomEvent('update-unread-count')))
                    .catch(() => {});
                }

                setConversations(prev => {
                    if (initialLoadRef.current) {
                        initialLoadRef.current = false;
                    }

                    return data.conversations.map(c =>
                        c.id === selectedConvIdRef.current ? { ...c, unread_count: 0 } : c
                    );
                });
            })
            .catch(() => {});
    }, [selectedWabaId]);

    const pollMessages = useCallback(() => {
        if (!selectedConvId) return;
        fetch(`/api/whatsapp/messages/${selectedConvId}`)
            .then(r => r.json())
            .then(data => {
                if (data.success) setMessages(data.messages);
            })
            .catch(() => {});
    }, [selectedConvId]);

    useEffect(() => {
        if (visible) pollConversations();
        const ci = setInterval(() => { if (visible) pollConversations(); }, 5000);
        return () => clearInterval(ci);
    }, [pollConversations, visible]);

    useEffect(() => {
        if (visible) pollMessages();
        const mi = setInterval(() => { if (visible) pollMessages(); }, 3000);
        return () => clearInterval(mi);
    }, [pollMessages, visible]);

    useEffect(() => {
        selectedConvIdRef.current = selectedConvId;
    }, [selectedConvId]);

    useEffect(() => {
        if (!selectedConvId) return;

        setConversations(prev => prev.map(c =>
            c.id === selectedConvId ? { ...c, unread_count: 0 } : c
        ));

        axios.post(`/api/whatsapp/conversations/${selectedConvId}/read`)
        .then(() => window.dispatchEvent(new CustomEvent('update-unread-count')))
        .catch(() => {});
    }, [selectedConvId]);

    const selectedConv = conversations.find(c => c.id === selectedConvId);

    const handleSelectConversation = (id) => {
        setSelectedConvId(id);
        setMobileView('chat');
    };

    const handleBackToList = () => {
        setMobileView('list');
    };

    const handleWabaChange = (id) => {
        setSelectedWabaId(Number(id));
        setSelectedConvId(null);
        setMobileView('list');
    };

    const handleSendText = async (text) => {
        if (!selectedConvId || !selectedWabaId) return;
        const resp = await axios.post('/api/whatsapp/send', { waba_id: selectedWabaId, to: selectedConv?.customer_phone, message: text });
        const data = resp.data;
        if (data.success) {
            setMessages(prev => [...prev, {
                id: Date.now(),
                from: 'business',
                body: text,
                type: 'text',
                is_incoming: false,
                status: 'sent',
                sent_at: new Date().toISOString(),
            }]);
        }
    };

    const handleSendTemplate = () => {
        setShowTemplatePicker(true);
    };

    const handleTemplateSend = async ({ body }) => {
        if (!selectedConvId || !selectedWabaId) return;
        const resp = await axios.post('/api/whatsapp/send', { waba_id: selectedWabaId, to: selectedConv?.customer_phone, message: body });
        const data = resp.data;
        if (data.success) {
            setMessages(prev => [...prev, {
                id: Date.now(),
                from: 'business',
                body,
                type: 'text',
                is_incoming: false,
                status: 'sent',
                sent_at: new Date().toISOString(),
            }]);
        }
        setShowTemplatePicker(false);
    };

    const connected = wabas.length > 0;

    return (
        <AuthenticatedLayout>
            <div className="-m-6 h-[calc(100vh-4rem)] flex flex-col">
                {!connected ? (
                    <div className="flex-1 flex items-center justify-center p-6">
                        <div className="text-center">
                            <div className="text-6xl mb-4">💬</div>
                            <h2 className="text-xl font-semibold mb-2">WhatsApp Conversations</h2>
                            <p className="text-gray-600 mb-4">Connect your WhatsApp Business Account to start chatting.</p>
                            <a href="/settings" className="inline-block px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600">
                                Connect WhatsApp
                            </a>
                        </div>
                    </div>
                ) : (
                    <div className="flex-1 flex flex-col">
                        {wabas.length > 1 && (
                            <div className="px-4 py-2 bg-white border-b border-gray-200 flex items-center gap-2">
                                <label className="text-sm text-gray-500 font-medium">WABA:</label>
                                <select
                                    value={selectedWabaId || ''}
                                    onChange={e => handleWabaChange(e.target.value)}
                                    className="text-sm border border-gray-300 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-green-500"
                                >
                                    {wabas.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                                </select>
                                <span className="text-xs text-gray-400 ml-auto hidden sm:inline">
                                    {conversations.length} conversation{conversations.length !== 1 ? 's' : ''} &middot; {messages.length} messages
                                </span>
                            </div>
                        )}
                        <div className="flex-1 flex overflow-hidden">
                            <div className={`${mobileView === 'chat' ? 'hidden' : 'flex'} lg:flex w-full lg:w-80 lg:w-96 shrink-0 flex-col`}>
                                <ConversationList
                                    conversations={conversations}
                                    selectedId={selectedConvId}
                                    onSelect={handleSelectConversation}
                                    loading={loadingConvs}
                                />
                            </div>
                            <div className={`${mobileView === 'chat' ? 'flex' : 'hidden'} lg:flex flex-1 flex-col min-w-0`}>
                                <div className="lg:hidden flex items-center gap-2 px-3 py-2 border-b border-gray-200 bg-white">
                                    <button
                                        onClick={handleBackToList}
                                        className="p-1 hover:bg-gray-100 rounded-lg transition"
                                    >
                                        <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
                                        </svg>
                                    </button>
                                    <p className="font-semibold text-gray-900 truncate text-sm">
                                        {selectedConv?.customer_name || selectedConv?.customer_phone}
                                    </p>
                                </div>
                                <MessageThread
                                    messages={messages}
                                    loading={loadingMsgs}
                                    customerName={selectedConv?.customer_name || selectedConv?.customer_phone}
                                />
                                {selectedConvId && (
                                    <MessageInput
                                        canText={selectedConv?.can_text ?? false}
                                        onSendText={handleSendText}
                                        onSendTemplate={handleSendTemplate}
                                        templates={templates}
                                    />
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
            {showTemplatePicker && selectedWabaId && (
                <TemplatePicker
                    wabaId={selectedWabaId}
                    onSend={handleTemplateSend}
                    onClose={() => setShowTemplatePicker(false)}
                />
            )}
        </AuthenticatedLayout>
    );
}
