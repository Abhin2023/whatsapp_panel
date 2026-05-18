import { useState, useEffect } from 'react';
import { Link, usePage } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';

export default function Dashboard() {
    const [stats, setStats] = useState(null);
    const [wabas, setWabas] = useState([]);
    const [recentConvs, setRecentConvs] = useState([]);
    const [contactCount, setContactCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [firstWabaId, setFirstWabaId] = useState(null);

    useEffect(() => {
        Promise.all([
            fetch('/api/admin/tenant/stats').then(r => r.json()),
            fetch('/api/whatsapp/wabas').then(r => r.json()),
        ]).then(([statsData, wabasData]) => {
            if (statsData.success) setStats(statsData.stats);
            if (wabasData.success && wabasData.wabas.length > 0) {
                setWabas(wabasData.wabas);
                setFirstWabaId(wabasData.wabas[0].id);
            }
        }).catch(() => {}).finally(() => setLoading(false));
    }, []);

    useEffect(() => {
        if (!firstWabaId) return;
        fetch(`/api/whatsapp/conversations/${firstWabaId}`)
            .then(r => r.json())
            .then(data => {
                if (data.success) setRecentConvs(data.conversations.slice(0, 5));
            })
            .catch(() => {});

        fetch(`/api/whatsapp/contacts/${firstWabaId}`)
            .then(r => r.json())
            .then(data => {
                if (data.success) setContactCount(data.contacts.length);
            })
            .catch(() => {});
    }, [firstWabaId]);

    const connected = (stats?.used_wabas || 0) > 0;

    const statCards = [
        { label: 'Messages Sent', value: stats?.total_messages_sent || 0, icon: '📤', color: 'bg-blue-500' },
        { label: 'Messages Received', value: stats?.total_messages_received || 0, icon: '📥', color: 'bg-green-500' },
        { label: 'Active Chats', value: stats?.open_conversations || recentConvs.filter(c => c.status === 'open').length, icon: '💬', color: 'bg-purple-500' },
        { label: 'Total Contacts', value: contactCount, icon: '👥', color: 'bg-orange-500' },
    ];

    const quickActions = [
        { label: 'New Broadcast', icon: '📢', color: 'from-blue-500 to-cyan-500', href: '/campaigns' },
        { label: 'Create Template', icon: '📝', color: 'from-green-500 to-emerald-500', href: '/templates' },
        { label: 'View Chat', icon: '💬', color: 'from-purple-500 to-pink-500', href: '/chat' },
        { label: 'Settings', icon: '⚙️', color: 'from-orange-500 to-yellow-500', href: '/settings' },
    ];

    const timeAgo = (date) => {
        if (!date) return '';
        const diff = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
        if (diff < 60) return 'just now';
        if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
        if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
        return `${Math.floor(diff / 86400)}d ago`;
    };

    return (
        <DashboardLayout title="Dashboard">
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900">Welcome back! 👋</h1>
                <p className="text-gray-500 mt-1">Here's what's happening with your business today.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                {statCards.map((stat, i) => (
                    <div key={i} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-gray-500 text-sm">{stat.label}</p>
                                <p className="text-3xl font-bold text-gray-900 mt-1">
                                    {(loading || !connected) ? (i === 3 ? '0' : '...') : stat.value.toLocaleString()}
                                </p>
                            </div>
                            <div className={`w-14 h-14 ${stat.color} rounded-2xl flex items-center justify-center text-2xl`}>
                                {stat.icon}
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {connected && (
                <div className="mb-8">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {quickActions.map((action, i) => (
                            <Link key={i} href={action.href}
                                className="group relative overflow-hidden rounded-xl p-4 bg-gray-50 hover:bg-gray-100 transition-all"
                            >
                                <div className={`absolute inset-0 bg-gradient-to-br ${action.color} opacity-0 group-hover:opacity-10 transition-opacity`}></div>
                                <div className="relative flex flex-col items-center gap-2">
                                    <span className="text-2xl">{action.icon}</span>
                                    <span className="text-sm font-medium text-gray-700">{action.label}</span>
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100">
                    <div className="flex items-center justify-between p-6 border-b border-gray-100">
                        <h2 className="text-lg font-semibold text-gray-900">Recent Conversations</h2>
                        <Link href="/chat" className="text-sm text-green-600 hover:text-green-700 font-medium">View All →</Link>
                    </div>
                    <div className="p-6 space-y-4">
                        {!connected ? (
                            <p className="text-gray-400 text-sm text-center py-4">Connect WhatsApp to see conversations</p>
                        ) : recentConvs.length === 0 ? (
                            <p className="text-gray-400 text-sm text-center py-4">No conversations yet</p>
                        ) : recentConvs.map((conv, i) => (
                            <div key={conv.id || i} className="flex items-start gap-4">
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white ${conv.last_message_at ? 'bg-green-500' : 'bg-gray-400'}`}>
                                    {(conv.customer_name || conv.customer_phone || '?').charAt(0).toUpperCase()}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between">
                                        <p className="font-medium text-gray-900">{conv.customer_name || conv.customer_phone}</p>
                                        <p className="text-xs text-gray-400">{timeAgo(conv.last_message_at)}</p>
                                    </div>
                                    <p className="text-sm text-gray-500 truncate">{conv.last_message || '—'}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl p-6 text-white">
                    <h2 className="text-lg font-semibold mb-4">Account Status</h2>
                    <div className="space-y-4">
                        <div className="flex items-center justify-between p-4 bg-white/10 rounded-xl">
                            <span>Current Plan</span>
                            <span className="font-medium">{stats?.plan_name || 'Free'}</span>
                        </div>
                        <div className="flex items-center justify-between p-4 bg-white/10 rounded-xl">
                            <span>Connected WABAs</span>
                            <span className="font-medium">{stats?.used_wabas || 0} / {stats?.max_wabas || 0}</span>
                        </div>
                        <div className="flex items-center justify-between p-4 bg-white/10 rounded-xl">
                            <span>Users</span>
                            <span className="font-medium">{stats?.total_users || 0} / {stats?.max_users || 0}</span>
                        </div>
                        <Link href="/settings"
                            className="block w-full py-3 bg-white text-green-600 font-medium rounded-xl hover:bg-green-50 transition text-center">
                            {stats?.subscription_status === 'active' ? 'Manage Subscription →' : 'Upgrade Plan →'}
                        </Link>
                    </div>
                </div>
            </div>

            {!connected ? (
                <div className="mt-8 bg-gradient-to-r from-green-50 to-emerald-50 rounded-2xl p-8 border border-green-100">
                    <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                        <div className="text-center md:text-left">
                            <h3 className="text-xl font-bold text-gray-900 mb-2">Connect Your WhatsApp Account</h3>
                            <p className="text-gray-600 max-w-lg">
                                Start sending and receiving messages by connecting your WhatsApp Business account.
                                It only takes a few minutes to set up.
                            </p>
                        </div>
                        <Link href="/settings"
                            className="px-8 py-4 bg-green-500 text-white font-bold rounded-xl hover:bg-green-600 transition-all transform hover:scale-105 shadow-lg inline-block">
                            Connect WhatsApp →
                        </Link>
                    </div>
                </div>
            ) : null}
        </DashboardLayout>
    );
}
