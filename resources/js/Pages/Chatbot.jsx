import { useState, useEffect, useCallback } from 'react';
import DashboardLayout from '../Layouts/DashboardLayout';
import ChatbotList from '../components/chatbot/ChatbotList';
import FlowBuilder from '../components/chatbot/FlowBuilder';

export default function Chatbot({ chatbots: initialChatbots, wabas }) {
    const [view, setView] = useState('list');
    const [chatbots, setChatbots] = useState(initialChatbots || []);
    const [currentBot, setCurrentBot] = useState(null);
    const [availableTemplates, setAvailableTemplates] = useState([]);

    const csrfToken = document.querySelector('meta[name="csrf-token"]')?.content;
    const headers = { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': csrfToken };
    const apiBase = '/api/whatsapp/chatbots';

    const fetchChatbots = useCallback(async () => {
        const res = await fetch(apiBase, { headers });
        const data = await res.json();
        if (data.chatbots) setChatbots(data.chatbots);
    }, []);

    const handleEdit = useCallback(async (id) => {
        const res = await fetch(`${apiBase}/${id}`, { headers });
        const data = await res.json();
        if (data.chatbot) {
            setCurrentBot(data.chatbot);

            const wabaId = data.chatbot.waba_id;
            const tplRes = await fetch(`/api/whatsapp/templates/${wabaId}`, { headers });
            const tplData = await tplRes.json();
            if (tplData.templates) setAvailableTemplates(tplData.templates);

            setView('builder');
        }
    }, []);

    const handleCreateNew = useCallback(async (bot) => {
        setCurrentBot(bot);

        const tplRes = await fetch(`/api/whatsapp/templates/${bot.whatsapp_business_account_id}`, { headers });
        const tplData = await tplRes.json();
        if (tplData.templates) setAvailableTemplates(tplData.templates);

        setView('builder');
        await fetchChatbots();
    }, [fetchChatbots]);

    const handleSave = useCallback(async (data) => {
        const res = await fetch(`${apiBase}/${currentBot.id}`, {
            method: 'PUT',
            headers,
            body: JSON.stringify(data),
        });
        const result = await res.json();
        if (result.success) {
            setCurrentBot((prev) => ({ ...prev, ...data }));
            await fetchChatbots();
            return true;
        }
        return false;
    }, [currentBot, fetchChatbots]);

    const handleActivate = useCallback(async (id) => {
        const res = await fetch(`${apiBase}/${id}/activate`, { method: 'POST', headers });
        const data = await res.json();
        if (data.success) {
            await fetchChatbots();
            setCurrentBot((prev) => prev?.id === id ? { ...prev, status: 'active' } : prev);
        } else {
            alert(data.error || 'Failed to activate');
        }
    }, [fetchChatbots]);

    const handleDeactivate = useCallback(async (id) => {
        const res = await fetch(`${apiBase}/${id}/deactivate`, { method: 'POST', headers });
        const data = await res.json();
        if (data.success) {
            await fetchChatbots();
            setCurrentBot((prev) => prev?.id === id ? { ...prev, status: 'inactive' } : prev);
        }
    }, [fetchChatbots]);

    const handleExport = useCallback(async () => {
        if (!currentBot?.id) return;
        const res = await fetch(`${apiBase}/${currentBot.id}/export`, { headers });
        const data = await res.json();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${data.name || 'chatbot'}.json`;
        a.click();
        URL.revokeObjectURL(url);
    }, [currentBot]);

    const handleDelete = useCallback(async (id) => {
        const res = await fetch(`${apiBase}/${id}`, { method: 'DELETE', headers });
        const data = await res.json();
        if (data.success) {
            await fetchChatbots();
        }
    }, [fetchChatbots]);

    const handleBack = useCallback(() => {
        setView('list');
        setCurrentBot(null);
    }, []);

    useEffect(() => {
        if (wabas?.length > 0) {
            const firstWaba = wabas[0];
            fetch(`/api/whatsapp/templates/${firstWaba.id}`, { headers })
                .then((r) => r.json())
                .then((d) => { if (d.templates) setAvailableTemplates(d.templates); })
                .catch(() => {});
        }
    }, []);

    return (
        <DashboardLayout title="Chatbot Builder">
            <div className="h-[calc(100vh-120px)] flex flex-col">
                {view === 'list' ? (
                    <ChatbotList
                        chatbots={chatbots}
                        wabas={wabas}
                        onCreateNew={handleCreateNew}
                        onEdit={handleEdit}
                        onActivate={handleActivate}
                        onDeactivate={handleDeactivate}
                        onDelete={handleDelete}
                        onExport={handleExport}
                    />
                ) : (
                    <FlowBuilder
                        bot={currentBot}
                        onSave={handleSave}
                        onActivate={handleActivate}
                        onDeactivate={handleDeactivate}
                        onExport={handleExport}
                        onBack={handleBack}
                        availableTemplates={availableTemplates}
                    />
                )}
            </div>
        </DashboardLayout>
    );
}
