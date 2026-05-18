import React, { useState, useEffect } from 'react';
import withAuth from '../hoc/withAuth';
import UserManagement from './admin/UserManagement';
import Settings from './admin/Settings';

const Dashboard = ({ auth }) => {
    const [currentView, setCurrentView] = useState('dashboard');
    const [wabas, setWabas] = useState([]);
    const [selectedWaba, setSelectedWaba] = useState(null);

    useEffect(() => {
        if (auth.isAuthenticated) {
            fetchWabas();
        }
    }, [auth.isAuthenticated]);

    const fetchWabas = async () => {
        try {
            const response = await fetch('/whatsapp/wabas');
            const data = await response.json();
            if (data.success && data.wabas?.length > 0) {
                setWabas(data.wabas);
                setSelectedWaba(data.wabas[0]);
            }
        } catch (err) {
            console.error('Failed to fetch WABAs:', err);
        }
    };

    const renderContent = () => {
        switch (currentView) {
            case 'dashboard':
                return <DashboardView wabas={wabas} selectedWaba={selectedWaba} />;
            case 'chat':
                return selectedWaba ? <ChatView waba={selectedWaba} /> : <NoWaba />;
            case 'templates':
                return selectedWaba ? <TemplatesView waba={selectedWaba} /> : <NoWaba />;
            case 'contacts':
                return selectedWaba ? <ContactsView waba={selectedWaba} /> : <NoWaba />;
            case 'users':
                return auth.isAdmin ? <UserManagement auth={auth} /> : <NotAuthorized />;
            case 'settings':
                return <Settings auth={auth} />;
            default:
                return <DashboardView wabas={wabas} selectedWaba={selectedWaba} />;
        }
    };

    const menuItems = [
        { id: 'dashboard', label: 'Dashboard', icon: '📊' },
        { id: 'chat', label: 'Chat', icon: '💬' },
        { id: 'templates', label: 'Templates', icon: '📝' },
        { id: 'contacts', label: 'Contacts', icon: '👥' },
    ];

    if (auth.isAdmin) {
        menuItems.push({ id: 'users', label: 'Users', icon: '👤' });
    }
    menuItems.push({ id: 'settings', label: 'Settings', icon: '⚙️' });

    return (
        <div className="flex h-screen bg-gray-100">
            <aside className="w-64 bg-white shadow-lg flex flex-col">
                <div className="p-4 border-b">
                    <h1 className="text-xl font-bold text-green-600">WhatsApp</h1>
                    <p className="text-sm text-gray-500">Dashboard</p>
                </div>

                {wabas.length > 1 && (
                    <div className="p-4 border-b">
                        <label className="text-xs text-gray-500">Select Account</label>
                        <select 
                            className="w-full mt-1 p-2 border rounded"
                            value={selectedWaba?.id || ''}
                            onChange={(e) => {
                                const waba = wabas.find(w => w.id === parseInt(e.target.value));
                                setSelectedWaba(waba);
                            }}
                        >
                            {wabas.map(w => (
                                <option key={w.id} value={w.id}>{w.name}</option>
                            ))}
                        </select>
                    </div>
                )}

                <nav className="flex-1 p-4">
                    {menuItems.map(item => (
                        <button
                            key={item.id}
                            onClick={() => setCurrentView(item.id)}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg mb-1 ${
                                currentView === item.id 
                                    ? 'bg-green-100 text-green-700' 
                                    : 'text-gray-600 hover:bg-gray-100'
                            }`}
                        >
                            <span>{item.icon}</span>
                            <span>{item.label}</span>
                        </button>
                    ))}
                </nav>

                <div className="p-4 border-t">
                    <div className="flex items-center gap-3 mb-3">
                        <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center text-white font-bold">
                            {auth.user?.name?.charAt(0) || 'U'}
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{auth.user?.name}</p>
                            <p className="text-xs text-gray-500 truncate">{auth.user?.email}</p>
                        </div>
                    </div>
                    <button
                        onClick={auth.logout}
                        className="w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded"
                    >
                        Logout
                    </button>
                </div>
            </aside>

            <main className="flex-1 overflow-hidden">
                {renderContent()}
            </main>
        </div>
    );
};

const NoWaba = () => (
    <div className="flex items-center justify-center h-full">
        <div className="text-center">
            <h2 className="text-2xl font-bold text-gray-400 mb-4">No WhatsApp Account</h2>
            <p className="text-gray-500 mb-4">Connect your WhatsApp account in Settings</p>
        </div>
    </div>
);

const NotAuthorized = () => (
    <div className="flex items-center justify-center h-full">
        <div className="text-center">
            <h2 className="text-2xl font-bold text-gray-400 mb-4">Access Denied</h2>
            <p className="text-gray-500">You don't have permission to view this page.</p>
        </div>
    </div>
);

const DashboardView = ({ wabas, selectedWaba }) => {
    const [analytics, setAnalytics] = useState(null);

    useEffect(() => {
        if (selectedWaba?.id) {
            fetchAnalytics();
        }
    }, [selectedWaba]);

    const fetchAnalytics = async () => {
        try {
            const response = await fetch(`/whatsapp/api/analytics/${selectedWaba.id}?days=30`);
            const data = await response.json();
            if (data.success) {
                setAnalytics(data);
            }
        } catch (err) {
            console.error('Failed to fetch analytics:', err);
        }
    };

    const summary = analytics?.summary || {};

    return (
        <div className="p-8 overflow-auto">
            <h2 className="text-2xl font-bold mb-6">Dashboard</h2>
            
            <div className="grid grid-cols-4 gap-6 mb-8">
                <div className="bg-white p-6 rounded-lg shadow">
                    <p className="text-gray-500 text-sm">Messages Sent</p>
                    <p className="text-3xl font-bold">{summary.total_messages_sent || 0}</p>
                </div>
                <div className="bg-white p-6 rounded-lg shadow">
                    <p className="text-gray-500 text-sm">Messages Received</p>
                    <p className="text-3xl font-bold">{summary.total_messages_received || 0}</p>
                </div>
                <div className="bg-white p-6 rounded-lg shadow">
                    <p className="text-gray-500 text-sm">Conversations</p>
                    <p className="text-3xl font-bold">{summary.total_conversations || 0}</p>
                </div>
                <div className="bg-white p-6 rounded-lg shadow">
                    <p className="text-gray-500 text-sm">Active</p>
                    <p className="text-3xl font-bold">{summary.open_conversations || 0}</p>
                </div>
            </div>
        </div>
    );
};

const ChatView = ({ waba }) => {
    const [conversations, setConversations] = useState([]);
    const [selectedConv, setSelectedConv] = useState(null);
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');

    useEffect(() => {
        fetchConversations();
    }, [waba]);

    const fetchConversations = async () => {
        try {
            const response = await fetch(`/whatsapp/api/conversations/${waba.id}`);
            const data = await response.json();
            if (data.success) {
                setConversations(data.conversations);
            }
        } catch (err) {
            console.error('Failed to fetch conversations:', err);
        }
    };

    const fetchMessages = async (convId) => {
        try {
            const response = await fetch(`/whatsapp/api/messages/${convId}`);
            const data = await response.json();
            if (data.success) {
                setMessages(data.messages);
            }
        } catch (err) {
            console.error('Failed to fetch messages:', err);
        }
    };

    const sendMessage = async () => {
        if (!newMessage.trim() || !selectedConv) return;

        try {
            const response = await fetch('/whatsapp/api/send', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    waba_id: waba.id,
                    to: selectedConv.customer_phone,
                    message: newMessage,
                }),
            });
            const data = await response.json();
            if (data.success) {
                setNewMessage('');
                fetchMessages(selectedConv.id);
            }
        } catch (err) {
            console.error('Failed to send message:', err);
        }
    };

    return (
        <div className="flex h-full">
            <div className="w-80 bg-white border-r flex flex-col">
                <div className="p-4 border-b">
                    <input 
                        type="text" 
                        placeholder="Search..."
                        className="w-full p-2 border rounded"
                    />
                </div>
                <div className="flex-1 overflow-auto">
                    {conversations.map(conv => (
                        <div 
                            key={conv.id}
                            onClick={() => {
                                setSelectedConv(conv);
                                fetchMessages(conv.id);
                            }}
                            className={`p-4 border-b cursor-pointer hover:bg-gray-50 ${
                                selectedConv?.id === conv.id ? 'bg-green-50' : ''
                            }`}
                        >
                            <p className="font-medium">{conv.customer_name || conv.customer_phone}</p>
                            <p className="text-sm text-gray-500 truncate">{conv.last_message}</p>
                        </div>
                    ))}
                </div>
            </div>

            <div className="flex-1 flex flex-col">
                {selectedConv ? (
                    <>
                        <div className="p-4 border-b bg-white">
                            <p className="font-semibold">{selectedConv.customer_name || selectedConv.customer_phone}</p>
                        </div>
                        <div className="flex-1 p-4 overflow-auto">
                            {messages.map(msg => (
                                <div 
                                    key={msg.id}
                                    className={`mb-2 ${
                                        msg.is_incoming ? 'text-left' : 'text-right'
                                    }`}
                                >
                                    <span className={`inline-block px-4 py-2 rounded-lg ${
                                        msg.is_incoming ? 'bg-gray-200' : 'bg-green-500 text-white'
                                    }`}>
                                        {msg.body}
                                    </span>
                                </div>
                            ))}
                        </div>
                        <div className="p-4 border-t bg-white">
                            <div className="flex gap-2">
                                <input 
                                    type="text"
                                    value={newMessage}
                                    onChange={(e) => setNewMessage(e.target.value)}
                                    onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                                    placeholder="Type a message..."
                                    className="flex-1 p-2 border rounded"
                                />
                                <button 
                                    onClick={sendMessage}
                                    className="px-4 py-2 bg-green-500 text-white rounded"
                                >
                                    Send
                                </button>
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="flex items-center justify-center h-full">
                        <p className="text-gray-400">Select a conversation</p>
                    </div>
                )}
            </div>
        </div>
    );
};

const TemplatesView = ({ waba }) => {
    const [templates, setTemplates] = useState([]);
    const [showCreate, setShowCreate] = useState(false);
    const [newTemplate, setNewTemplate] = useState({ name: '', body: '' });

    useEffect(() => {
        fetchTemplates();
    }, [waba]);

    const fetchTemplates = async () => {
        try {
            const response = await fetch(`/whatsapp/api/templates/${waba.id}`);
            const data = await response.json();
            if (data.success) {
                setTemplates(data.templates);
            }
        } catch (err) {
            console.error('Failed to fetch templates:', err);
        }
    };

    const createTemplate = async () => {
        try {
            await fetch(`/whatsapp/api/templates/${waba.id}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newTemplate),
            });
            setShowCreate(false);
            setNewTemplate({ name: '', body: '' });
            fetchTemplates();
        } catch (err) {
            console.error('Failed to create template:', err);
        }
    };

    return (
        <div className="p-8">
            <div className="flex justify-between mb-6">
                <h2 className="text-2xl font-bold">Templates</h2>
                <button
                    onClick={() => setShowCreate(true)}
                    className="px-4 py-2 bg-green-500 text-white rounded"
                >
                    Create
                </button>
            </div>

            {showCreate && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white p-6 rounded-lg w-96">
                        <h3 className="text-lg font-bold mb-4">Create Template</h3>
                        <input
                            type="text"
                            placeholder="Name"
                            value={newTemplate.name}
                            onChange={(e) => setNewTemplate({ ...newTemplate, name: e.target.value })}
                            className="w-full p-2 border rounded mb-3"
                        />
                        <textarea
                            placeholder="Body"
                            value={newTemplate.body}
                            onChange={(e) => setNewTemplate({ ...newTemplate, body: e.target.value })}
                            className="w-full p-2 border rounded mb-3 h-32"
                        />
                        <div className="flex gap-2">
                            <button
                                onClick={() => setShowCreate(false)}
                                className="flex-1 px-4 py-2 border rounded"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={createTemplate}
                                className="flex-1 px-4 py-2 bg-green-500 text-white rounded"
                            >
                                Save
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-3 gap-4">
                {templates.map(template => (
                    <div key={template.id} className="bg-white p-4 rounded-lg shadow">
                        <h3 className="font-semibold">{template.name}</h3>
                        <p className="text-sm text-gray-600">{template.body}</p>
                    </div>
                ))}
            </div>
        </div>
    );
};

const ContactsView = ({ waba }) => {
    const [contacts, setContacts] = useState([]);

    useEffect(() => {
        fetchContacts();
    }, [waba]);

    const fetchContacts = async () => {
        try {
            const response = await fetch(`/whatsapp/api/contacts/${waba.id}`);
            const data = await response.json();
            if (data.success) {
                setContacts(data.contacts);
            }
        } catch (err) {
            console.error('Failed to fetch contacts:', err);
        }
    };

    return (
        <div className="p-8">
            <h2 className="text-2xl font-bold mb-6">Contacts</h2>
            <div className="bg-white rounded-lg shadow">
                <table className="w-full">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-4 py-3 text-left">Phone</th>
                            <th className="px-4 py-3 text-left">Name</th>
                            <th className="px-4 py-3 text-left">Company</th>
                        </tr>
                    </thead>
                    <tbody>
                        {contacts.map(contact => (
                            <tr key={contact.id} className="border-t">
                                <td className="px-4 py-3">{contact.phone}</td>
                                <td className="px-4 py-3">{contact.name || '-'}</td>
                                <td className="px-4 py-3">{contact.company || '-'}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default withAuth(Dashboard);