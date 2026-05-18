import { Head, Link, usePage } from '@inertiajs/react';
import { useState, useEffect, useRef } from 'react';
import ClockDisplay from '../components/ClockDisplay';
import usePageVisible from '../hooks/usePageVisible';

export default function DashboardLayout({ children, title = 'Dashboard' }) {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [totalUnread, setTotalUnread] = useState(0);
    const initialLoadRef = useRef(true);
    const audioRef = useRef(null);
    const visible = usePageVisible();

    useEffect(() => {
        const audio = new Audio('/social-media-logout-sound.mp3');
        audio.preload = 'auto';
        audioRef.current = audio;

        const unlock = () => {
            audio.play().then(() => { audio.pause(); audio.currentTime = 0; }).catch(() => {});
            document.removeEventListener('click', unlock);
            document.removeEventListener('touchstart', unlock);
        };
        document.addEventListener('click', unlock, { once: true });
        document.addEventListener('touchstart', unlock, { once: true });

        return () => {
            document.removeEventListener('click', unlock);
            document.removeEventListener('touchstart', unlock);
        };
    }, []);

    useEffect(() => {
        const fetchUnread = () => {
            fetch('/api/whatsapp/unread-count')
                .then(r => r.json())
                .then(data => { 
                    if (data.success) {
                        setTotalUnread(prev => {
                            if (!initialLoadRef.current && data.total > prev) {
                                if (audioRef.current) {
                                    audioRef.current.currentTime = 0;
                                    audioRef.current.play().catch(() => {});
                                }
                            }
                            initialLoadRef.current = false;
                            return data.total;
                        });
                    }
                })
                .catch(() => {});
        };
        if (visible) fetchUnread();
        const ui = setInterval(() => { if (visible) fetchUnread(); }, 10000);
        window.addEventListener('update-unread-count', fetchUnread);
        return () => {
            clearInterval(ui);
            window.removeEventListener('update-unread-count', fetchUnread);
        };
    }, [visible]);

    const { props } = usePage();
    const user = props.auth?.user;
    const { url } = usePage();
    const currentPath = url;

    const menuItems = [
        { path: '/dashboard', label: 'Dashboard', icon: '📊' },
        { path: '/chat', label: 'Chat', icon: '💬' },
        { path: '/chatbot', label: 'Chatbot', icon: '🤖' },
        { path: '/campaigns', label: 'Campaigns', icon: '📢' },
        { path: '/templates', label: 'Templates', icon: '📝' },
        { path: '/contacts', label: 'Contacts', icon: '👥' },
        { path: '/settings', label: 'Settings', icon: '⚙️' },
    ];

    const superAdminNav = user?.role === 'super_admin' ? [
        { name: 'Super Admin', href: '/super/dashboard', icon: '👑' },
        { name: 'Manage Plans', href: '/super/plans', icon: '📋' },
        { name: 'Manage Tenants', href: '/super/tenants', icon: '🏢' },
    ] : [];

    const isActive = (path) => currentPath === path;

    return (
        <>
            <Head title={`${title} - WA Dashboard`} />
            
            {/* Sidebar */}
            <aside className={`fixed top-0 left-0 z-40 h-screen w-72 bg-gradient-to-b from-gray-900 to-gray-800 transform transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0`}>
                {/* Logo */}
                <div className="flex items-center gap-3 px-6 py-6 border-b border-gray-700">
                    <div className="w-10 h-10 bg-green-500 rounded-xl flex items-center justify-center">
                        <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.673.15-.197.297-.767.964-.94 1.164-.173.199-.347.223-.644.075-.197-.17-1.197-.768-2.283-1.519-1.39-.959-.897-1.654.197-2.229.323-.171.707-.371 1.519-.748 1.07.149 2.073.298 2.992.596.297.149.472.223.673.148.297-.149.767-.964 1.064-1.549.174-.347.347-.297.614-.223.495.149 1.792.744 2.283 1.519.347.498.496 1.123.496 1.441-.074.372-.496.867-1.064 1.519-.297.297-.446 1.044-.496 1.441-.075.595-.075.994-.075 1.441 0 .595.149 1.092.496 1.441.298.297 1.032 1.519 2.229 2.283.866.551 1.792.744 2.283.596.595-.149 1.232-.496 1.674-.744-.173-.223-.297-.496-.347-.768-.174-.595.075-1.232.496-1.764-.15-.223-.421-.496-.673-.768z"/>
                            <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm0 19.5c-4.142 0-7.5-3.358-7.5-7.5S7.858 4.5 12 4.5s7.5 3.358 7.5 7.5-3.358 7.5-7.5 7.5z"/>
                        </svg>
                    </div>
                    <div>
                        <h1 className="text-white font-bold">WA Dashboard</h1>
                        <p className="text-gray-400 text-xs">Business Messaging</p>
                    </div>
                </div>

                {/* Navigation */}
                <nav className="p-4 space-y-1 overflow-y-auto" style={{ maxHeight: 'calc(100vh - 180px)' }}>
                    {menuItems.map((item, i) => (
                        <Link
                            key={i}
                            href={item.path}
                            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                                isActive(item.path)
                                    ? 'bg-green-500/20 text-green-400'
                                    : 'text-gray-300 hover:bg-gray-700/50 hover:text-white'
                            }`}
                        >
                            <span className="relative">
                                <span className="text-xl">{item.icon}</span>
                                {item.label === 'Chat' && totalUnread > 0 && (
                                    <span className="absolute -top-1.5 -right-1.5 bg-green-500 text-white text-[10px] font-bold min-w-[18px] h-[18px] rounded-full flex items-center justify-center leading-none px-1 shadow-lg">
                                        {totalUnread > 9 ? '9+' : totalUnread}
                                    </span>
                                )}
                            </span>
                            <span className="font-medium">{item.label}</span>
                        </Link>
                    ))}
                    {superAdminNav.length > 0 && (
                        <>
                            <div className="pt-4 pb-1 px-4">
                                <p className="text-xs uppercase tracking-wider text-gray-500 font-semibold">Administration</p>
                            </div>
                            {superAdminNav.map((item) => (
                                <Link
                                    key={item.name}
                                    href={item.href}
                                    className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                                        isActive(item.href)
                                            ? 'bg-purple-500/20 text-purple-400'
                                            : 'text-gray-300 hover:bg-gray-700/50 hover:text-white'
                                    }`}
                                >
                                    <span className="text-xl">{item.icon}</span>
                                    <span className="font-medium">{item.name}</span>
                                </Link>
                            ))}
                        </>
                    )}
                </nav>

                {/* Bottom Section with User and Sign Out */}
                <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-700 bg-gray-900">
                    <div className="flex items-center gap-3 px-2">
                        <div className="w-10 h-10 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center text-white font-bold">
                            {user?.name?.charAt(0) || 'U'}
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-white font-medium truncate">{user?.name || 'User'}</p>
                            <p className="text-gray-400 text-xs truncate">{user?.email || ''}</p>
                        </div>
                    </div>
                    <Link
                        href="/logout"
                        method="post"
                        as="button"
                        className="mt-3 w-full text-left px-3 py-2 text-sm text-red-400 hover:text-red-300 transition rounded-lg hover:bg-gray-800"
                    >
                        Sign Out
                    </Link>
                </div>
            </aside>

            {/* Mobile overlay */}
            {sidebarOpen && (
                <div 
                    className="fixed inset-0 z-30 bg-black/50 md:hidden"
                    onClick={() => setSidebarOpen(false)}
                ></div>
            )}

            {/* Main Content */}
            <div className="md:ml-72 min-h-screen bg-gray-50">
                {/* Top Header */}
                <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-lg border-b border-gray-200">
                    <div className="flex items-center justify-between px-6 py-4">
                        <div className="flex items-center gap-4">
                            <button
                                onClick={() => setSidebarOpen(!sidebarOpen)}
                                className="md:hidden p-2 rounded-lg hover:bg-gray-100"
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
                                </svg>
                            </button>
                            <h2 className="text-xl font-bold text-gray-800">{title}</h2>
                        </div>
                        <div className="flex items-center gap-4">
                            <Link
                                href="/settings"
                                className="p-2 rounded-lg hover:bg-gray-100"
                                title="Settings"
                            >
                                <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                            </Link>
                            <div className="hidden md:block text-right">
                                <p className="text-sm font-medium text-gray-800">
                                    {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
                                </p>
                                <p className="text-xs text-gray-500">
                                    <ClockDisplay />
                                </p>
                            </div>
                            <Link
                                href="/logout"
                                method="post"
                                as="button"
                                className="p-2 rounded-lg hover:bg-gray-100 text-red-500"
                                title="Sign Out"
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                                </svg>
                            </Link>
                        </div>
                    </div>
                </header>

                {/* Page Content */}
                <main className="p-6">
                    {children}
                </main>
            </div>
        </>
    );
}
