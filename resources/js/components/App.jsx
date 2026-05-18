import React, { useState, useEffect } from 'react';

const App = () => {
    const [currentView, setCurrentView] = useState('dashboard');
    const [selectedWaba, setSelectedWaba] = useState(null);
    const [wabas, setWabas] = useState([]);

    useEffect(() => {
        fetchWabas();
    }, []);

    const fetchWabas = async () => {
        try {
            const response = await fetch('/whatsapp/wabas');
            const data = await response.json();
            if (data.success && data.wabas.length > 0) {
                setWabas(data.wabas);
                setSelectedWaba(data.wabas[0]);
            }
        } catch (err) {
            console.error('Failed to fetch WABAs:', err);
        }
    };

    const renderContent = () => {
        if (!selectedWaba) {
            return <NoWaba />;
        }

        switch (currentView) {
            case 'dashboard':
                return <Dashboard waba={selectedWaba} />;
            case 'chat':
                return <Chat waba={selectedWaba} />;
            case 'templates':
                return <Templates waba={selectedWaba} />;
            case 'contacts':
                return <Contacts waba={selectedWaba} />;
            case 'settings':
                return <Settings waba={selectedWaba} />;
            default:
                return <Dashboard waba={selectedWaba} />;
        }
    };

    return (
        <div className="flex h-screen bg-gray-100">
            <Sidebar 
                currentView={currentView} 
                onViewChange={setCurrentView}
                wabas={wabas}
                selectedWaba={selectedWaba}
                onWabaChange={setSelectedWaba}
            />
            <main className="flex-1 overflow-hidden">
                {renderContent()}
            </main>
        </div>
    );
};

const Sidebar = ({ currentView, onViewChange, wabas, selectedWaba, onWabaChange }) => {
    const menuItems = [
        { id: 'dashboard', label: 'Dashboard', icon: '📊' },
        { id: 'chat', label: 'Chat', icon: '💬' },
        { id: 'templates', label: 'Templates', icon: '📝' },
        { id: 'contacts', label: 'Contacts', icon: '👥' },
        { id: 'settings', label: 'Settings', icon: '⚙️' },
    ];

    return (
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
                        value={selectedWaba?.id}
                        onChange={(e) => {
                            const waba = wabas.find(w => w.id === parseInt(e.target.value));
                            onWabaChange(waba);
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
                        onClick={() => onViewChange(item.id)}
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
                <p className="text-xs text-gray-400">v1.0.0</p>
            </div>
        </aside>
    );
};

const NoWaba = () => (
    <div className="flex items-center justify-center h-full">
        <div className="text-center">
            <h2 className="text-2xl font-bold text-gray-400 mb-4">No WhatsApp Account</h2>
            <p className="text-gray-500">Connect your WhatsApp account to get started</p>
        </div>
    </div>
);

const Dashboard = ({ waba }) => {
    const [analytics, setAnalytics] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchAnalytics();
    }, [waba]);

    const fetchAnalytics = async () => {
        try {
            const response = await fetch(`/whatsapp/api/analytics/${waba.id}?days=30`);
            const data = await response.json();
            if (data.success) {
                setAnalytics(data);
            }
        } catch (err) {
            console.error('Failed to fetch analytics:', err);
        }
        setLoading(false);
    };

    if (loading) {
        return <div className="p-8">Loading...</div>;
    }

    const summary = analytics?.summary || {};

    return (
        <div className="p-8 overflow-auto">
            <h2 className="text-2xl font-bold mb-6">Dashboard</h2>
            
            <div className="grid grid-cols-4 gap-6 mb-8">
                <StatCard title="Total Sent" value={summary.total_messages_sent || 0} icon="📤" />
                <StatCard title="Total Received" value={summary.total_messages_received || 0} icon="📥" />
                <StatCard title="Conversations" value={summary.total_conversations || 0} icon="💬" />
                <StatCard title="Active" value={summary.open_conversations || 0} icon="✅" />
            </div>

            <div className="grid grid-cols-2 gap-6">
                <div className="bg-white p-6 rounded-lg shadow">
                    <h3 className="font-semibold mb-4">Recent Activity</h3>
                    <div className="space-y-3">
                        {analytics?.analytics?.slice(0, 5).map((item, i) => (
                            <div key={i} className="flex justify-between border-b pb-2">
                                <span className="text-gray-600">{item.date}</span>
                                <span>{item.messages_sent + item.messages_received} messages</span>
                            </div>
                        )) || <p className="text-gray-400">No data yet</p>}
                    </div>
                </div>

                <div className="bg-white p-6 rounded-lg shadow">
                    <h3 className="font-semibold mb-4">Quick Actions</h3>
                    <div className="space-y-2">
                        <button className="w-full text-left px-4 py-2 bg-gray-50 rounded hover:bg-gray-100">
                            Send Broadcast Message
                        </button>
                        <button className="w-full text-left px-4 py-2 bg-gray-50 rounded hover:bg-gray-100">
                            Create Quick Reply
                        </button>
                        <button className="w-full text-left px-4 py-2 bg-gray-50 rounded hover:bg-gray-100">
                            View Reports
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

const StatCard = ({ title, value, icon }) => (
    <div className="bg-white p-6 rounded-lg shadow">
        <div className="flex items-center justify-between">
            <div>
                <p className="text-gray-500 text-sm">{title}</p>
                <p className="text-3xl font-bold mt-1">{value}</p>
            </div>
            <span className="text-4xl">{icon}</span>
        </div>
    </div>
);

const Chat = ({ waba }) => {
    const [conversations, setConversations] = useState([]);
    const [selectedConv, setSelectedConv] = useState(null);
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [loading, setLoading] = useState(true);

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
        setLoading(false);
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

    const selectConversation = (conv) => {
        setSelectedConv(conv);
        fetchMessages(conv.id);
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
                fetchConversations();
            }
        } catch (err) {
            console.error('Failed to send message:', err);
        }
    };

    if (loading) {
        return <div className="p-8">Loading...</div>;
    }

    return (
        <div className="flex h-full">
            <div className="w-80 bg-white border-r flex flex-col">
                <div className="p-4 border-b">
                    <input 
                        type="text" 
                        placeholder="Search conversations..."
                        className="w-full p-2 border rounded"
                    />
                </div>
                <div className="flex-1 overflow-auto">
                    {conversations.map(conv => (
                        <div 
                            key={conv.id}
                            onClick={() => selectConversation(conv)}
                            className={`p-4 border-b cursor-pointer hover:bg-gray-50 ${
                                selectedConv?.id === conv.id ? 'bg-green-50' : ''
                            }`}
                        >
                            <div className="flex justify-between">
                                <span className="font-medium">{conv.customer_name || conv.customer_phone}</span>
                                {conv.unread_count > 0 && (
                                    <span className="bg-green-500 text-white text-xs px-2 py-0.5 rounded-full">
                                        {conv.unread_count}
                                    </span>
                                )}
                            </div>
                            <p className="text-sm text-gray-500 truncate">{conv.last_message}</p>
                        </div>
                    ))}
                </div>
            </div>

            <div className="flex-1 flex flex-col">
                {selectedConv ? (
                    <>
                        <div className="p-4 border-b bg-white">
                            <h3 className="font-semibold">
                                {selectedConv.customer_name || selectedConv.customer_phone}
                            </h3>
                            <p className="text-sm text-gray-500">{selectedConv.customer_phone}</p>
                        </div>
                        <div className="flex-1 p-4 overflow-auto">
                            {messages.map(msg => (
                                <div 
                                    key={msg.id}
                                    className={`mb-3 ${
                                        msg.is_incoming ? 'text-left' : 'text-right'
                                    }`}
                                >
                                    <span className={`inline-block px-4 py-2 rounded-lg ${
                                        msg.is_incoming 
                                            ? 'bg-gray-200' 
                                            : 'bg-green-500 text-white'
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
                                    className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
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

const Templates = ({ waba }) => {
    const [templates, setTemplates] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showCreate, setShowCreate] = useState(false);
    const [newTemplate, setNewTemplate] = useState({ name: '', body: '', category: 'UTILITY' });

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
        setLoading(false);
    };

    const createTemplate = async () => {
        try {
            const response = await fetch(`/whatsapp/api/templates/${waba.id}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newTemplate),
            });
            const data = await response.json();
            if (data.success) {
                setShowCreate(false);
                setNewTemplate({ name: '', body: '', category: 'UTILITY' });
                fetchTemplates();
            }
        } catch (err) {
            console.error('Failed to create template:', err);
        }
    };

    const deleteTemplate = async (id) => {
        try {
            await fetch(`/whatsapp/api/templates/${id}`, { method: 'DELETE' });
            fetchTemplates();
        } catch (err) {
            console.error('Failed to delete template:', err);
        }
    };

    if (loading) {
        return <div className="p-8">Loading...</div>;
    }

    return (
        <div className="p-8 overflow-auto">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold">Templates</h2>
                <div className="flex gap-2">
                    <button 
                        onClick={() => fetchTemplates()}
                        className="px-4 py-2 border rounded hover:bg-gray-50"
                    >
                        Sync
                    </button>
                    <button 
                        onClick={() => setShowCreate(true)}
                        className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
                    >
                        Create
                    </button>
                </div>
            </div>

            {showCreate && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                    <div className="bg-white p-6 rounded-lg w-96">
                        <h3 className="text-lg font-bold mb-4">Create Template</h3>
                        <input
                            type="text"
                            placeholder="Template Name"
                            value={newTemplate.name}
                            onChange={(e) => setNewTemplate({...newTemplate, name: e.target.value})}
                            className="w-full p-2 border rounded mb-3"
                        />
                        <textarea
                            placeholder="Template Body"
                            value={newTemplate.body}
                            onChange={(e) => setNewTemplate({...newTemplate, body: e.target.value})}
                            className="w-full p-2 border rounded mb-3 h-32"
                        />
                        <select
                            value={newTemplate.category}
                            onChange={(e) => setNewTemplate({...newTemplate, category: e.target.value})}
                            className="w-full p-2 border rounded mb-3"
                        >
                            <option value="UTILITY">Utility</option>
                            <option value="MARKETING">Marketing</option>
                            <option value="AUTHENTICATION">Authentication</option>
                        </select>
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
                        <div className="flex justify-between items-start mb-2">
                            <h3 className="font-semibold">{template.name}</h3>
                            <span className={`text-xs px-2 py-1 rounded ${
                                template.status === 'APPROVED' 
                                    ? 'bg-green-100 text-green-800'
                                    : template.status === 'PENDING'
                                    ? 'bg-yellow-100 text-yellow-800'
                                    : 'bg-gray-100'
                            }`}>
                                {template.status || 'Local'}
                            </span>
                        </div>
                        <p className="text-sm text-gray-600 mb-2">{template.body}</p>
                        <p className="text-xs text-gray-400">{template.language}</p>
                        <button 
                            onClick={() => deleteTemplate(template.id)}
                            className="mt-2 text-red-500 text-sm hover:underline"
                        >
                            Delete
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
};

const Contacts = ({ waba }) => {
    const [contacts, setContacts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [showCreate, setShowCreate] = useState(false);
    const [newContact, setNewContact] = useState({ phone: '', name: '', email: '', company: '', notes: '' });

    useEffect(() => {
        fetchContacts();
    }, [waba, search]);

    const fetchContacts = async () => {
        try {
            const url = search 
                ? `/whatsapp/api/contacts/${waba.id}?search=${encodeURIComponent(search)}`
                : `/whatsapp/api/contacts/${waba.id}`;
            const response = await fetch(url);
            const data = await response.json();
            if (data.success) {
                setContacts(data.contacts);
            }
        } catch (err) {
            console.error('Failed to fetch contacts:', err);
        }
        setLoading(false);
    };

    const createContact = async () => {
        try {
            const response = await fetch(`/whatsapp/api/contacts/${waba.id}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newContact),
            });
            const data = await response.json();
            if (data.success) {
                setShowCreate(false);
                setNewContact({ phone: '', name: '', email: '', company: '', notes: '' });
                fetchContacts();
            }
        } catch (err) {
            console.error('Failed to create contact:', err);
        }
    };

    const deleteContact = async (id) => {
        try {
            await fetch(`/whatsapp/api/contacts/${id}`, { method: 'DELETE' });
            fetchContacts();
        } catch (err) {
            console.error('Failed to delete contact:', err);
        }
    };

    const importContacts = async () => {
        try {
            await fetch(`/whatsapp/api/contacts/import/${waba.id}`, { method: 'POST' });
            fetchContacts();
        } catch (err) {
            console.error('Failed to import contacts:', err);
        }
    };

    if (loading) {
        return <div className="p-8">Loading...</div>;
    }

    return (
        <div className="p-8 overflow-auto">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold">Contacts</h2>
                <div className="flex gap-2">
                    <button 
                        onClick={importContacts}
                        className="px-4 py-2 border rounded hover:bg-gray-50"
                    >
                        Import from Chat
                    </button>
                    <button 
                        onClick={() => setShowCreate(true)}
                        className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
                    >
                        Add Contact
                    </button>
                </div>
            </div>

            <div className="mb-4">
                <input
                    type="text"
                    placeholder="Search contacts..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-64 p-2 border rounded"
                />
            </div>

            {showCreate && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                    <div className="bg-white p-6 rounded-lg w-96">
                        <h3 className="text-lg font-bold mb-4">Add Contact</h3>
                        <input
                            type="text"
                            placeholder="Phone"
                            value={newContact.phone}
                            onChange={(e) => setNewContact({...newContact, phone: e.target.value})}
                            className="w-full p-2 border rounded mb-3"
                        />
                        <input
                            type="text"
                            placeholder="Name"
                            value={newContact.name}
                            onChange={(e) => setNewContact({...newContact, name: e.target.value})}
                            className="w-full p-2 border rounded mb-3"
                        />
                        <input
                            type="email"
                            placeholder="Email"
                            value={newContact.email}
                            onChange={(e) => setNewContact({...newContact, email: e.target.value})}
                            className="w-full p-2 border rounded mb-3"
                        />
                        <input
                            type="text"
                            placeholder="Company"
                            value={newContact.company}
                            onChange={(e) => setNewContact({...newContact, company: e.target.value})}
                            className="w-full p-2 border rounded mb-3"
                        />
                        <textarea
                            placeholder="Notes"
                            value={newContact.notes}
                            onChange={(e) => setNewContact({...newContact, notes: e.target.value})}
                            className="w-full p-2 border rounded mb-3 h-24"
                        />
                        <div className="flex gap-2">
                            <button 
                                onClick={() => setShowCreate(false)}
                                className="flex-1 px-4 py-2 border rounded"
                            >
                                Cancel
                            </button>
                            <button 
                                onClick={createContact}
                                className="flex-1 px-4 py-2 bg-green-500 text-white rounded"
                            >
                                Save
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="bg-white rounded-lg shadow">
                <table className="w-full">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-4 py-3 text-left">Phone</th>
                            <th className="px-4 py-3 text-left">Name</th>
                            <th className="px-4 py-3 text-left">Email</th>
                            <th className="px-4 py-3 text-left">Company</th>
                            <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {contacts.map(contact => (
                            <tr key={contact.id} className="border-t">
                                <td className="px-4 py-3">{contact.phone}</td>
                                <td className="px-4 py-3">{contact.name || '-'}</td>
                                <td className="px-4 py-3">{contact.email || '-'}</td>
                                <td className="px-4 py-3">{contact.company || '-'}</td>
                                <td className="px-4 py-3 text-right">
                                    <button 
                                        onClick={() => deleteContact(contact.id)}
                                        className="text-red-500 hover:underline"
                                    >
                                        Delete
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

const Settings = ({ waba }) => {
    const [phoneNumbers, setPhoneNumbers] = useState([]);

    useEffect(() => {
        fetchPhoneNumbers();
    }, [waba]);

    const fetchPhoneNumbers = async () => {
        try {
            const response = await fetch(`/whatsapp/phone-numbers/${waba.id}`);
            const data = await response.json();
            if (data.success) {
                setPhoneNumbers(data.phone_numbers || []);
            }
        } catch (err) {
            console.error('Failed to fetch phone numbers:', err);
        }
    };

    return (
        <div className="p-8 overflow-auto">
            <h2 className="text-2xl font-bold mb-6">Settings</h2>

            <div className="grid grid-cols-2 gap-6">
                <div className="bg-white p-6 rounded-lg shadow">
                    <h3 className="font-semibold mb-4">Account Info</h3>
                    <div className="space-y-3">
                        <div>
                            <label className="text-sm text-gray-500">WABA ID</label>
                            <p className="font-mono">{waba.waba_id}</p>
                        </div>
                        <div>
                            <label className="text-sm text-gray-500">Name</label>
                            <p>{waba.name}</p>
                        </div>
                        <div>
                            <label className="text-sm text-gray-500">Timezone</label>
                            <p>{waba.timezone_id}</p>
                        </div>
                        <div>
                            <label className="text-sm text-gray-500">Currency</label>
                            <p>{waba.currency}</p>
                        </div>
                        <div>
                            <label className="text-sm text-gray-500">Token Status</label>
                            <span className={`px-2 py-1 rounded text-sm ${
                                waba.is_token_expired 
                                    ? 'bg-red-100 text-red-800' 
                                    : 'bg-green-100 text-green-800'
                            }`}>
                                {waba.is_token_expired ? 'Expired' : 'Active'}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="bg-white p-6 rounded-lg shadow">
                    <h3 className="font-semibold mb-4">Phone Numbers</h3>
                    <div className="space-y-3">
                        {phoneNumbers.map(phone => (
                            <div key={phone.id} className="p-3 bg-gray-50 rounded">
                                <p className="font-medium">{phone.display_phone_number}</p>
                                <p className="text-sm text-gray-500">{phone.verified_name}</p>
                                <span className={`text-xs px-2 py-1 rounded ${
                                    phone.quality_rating === 'GREEN' 
                                        ? 'bg-green-100 text-green-800'
                                        : phone.quality_rating === 'YELLOW'
                                        ? 'bg-yellow-100 text-yellow-800'
                                        : 'bg-gray-100'
                                }`}>
                                    {phone.quality_rating || 'Unknown'}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="mt-6 bg-white p-6 rounded-lg shadow">
                <h3 className="font-semibold mb-4">Webhook Configuration</h3>
                <div className="space-y-3">
                    <div>
                        <label className="text-sm text-gray-500">Webhook URL</label>
                        <p className="font-mono text-sm">/whatsapp/webhook</p>
                    </div>
                    <div>
                        <label className="text-sm text-gray-500">Verify Token</label>
                        <p className="font-mono text-sm">Configure in .env</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default App;