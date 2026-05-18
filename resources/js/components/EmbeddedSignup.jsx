import React, { useState, useEffect } from 'react';

const EmbeddedSignup = () => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(false);
    const [businessInfo, setBusinessInfo] = useState(null);
    const [wabas, setWabas] = useState([]);

    useEffect(() => {
        fetchWabas();
    }, []);

    const fetchWabas = async () => {
        try {
            const response = await fetch('/whatsapp/wabas');
            const data = await response.json();
            if (data.success) {
                setWabas(data.wabas || []);
            }
        } catch (err) {
            console.error('Failed to fetch WABAs:', err);
        }
    };

    const handleConnectWhatsApp = async () => {
        setLoading(true);
        setError(null);

        try {
            const urlResponse = await fetch('/whatsapp/embedded-signup/url');
            const urlData = await urlResponse.json();

            if (!urlData.success) {
                setError('Failed to get onboarding URL');
                setLoading(false);
                return;
            }

            const width = 600;
            const height = 700;
            const left = window.screenX + (window.outerWidth - width) / 2;
            const top = window.screenY + (window.outerHeight - height) / 2;

            const popup = window.open(
                urlData.url,
                'WhatsApp Embedded Signup',
                `width=${width},height=${height},left=${left},top=${top}`
            );

            const checkPopup = setInterval(() => {
                if (popup.closed) {
                    clearInterval(checkPopup);
                    setLoading(false);
                    fetchWabas();
                }
            }, 500);

            window.addEventListener('message', (event) => {
                if (event.data?.type === 'whatsapp_oauth_callback') {
                    clearInterval(checkPopup);
                    handleOAuthCallback(event.data.code);
                }
            });
        } catch (err) {
            setError('Failed to initiate WhatsApp connection');
            setLoading(false);
        }
    };

    const handleOAuthCallback = async (code) => {
        try {
            const response = await fetch('/whatsapp/embedded-signup/callback?code=' + encodeURIComponent(code));
            const data = await response.json();

            if (data.success) {
                if (data.requires_waba_creation) {
                    setBusinessInfo({
                        business_id: data.business_id,
                        business_name: data.business_name,
                    });
                } else {
                    setSuccess(true);
                    fetchWabas();
                }
            } else {
                setError(data.error || 'Failed to complete signup');
            }
        } catch (err) {
            setError('Failed to process OAuth callback');
        }
        setLoading(false);
    };

    const handleCreateWaba = async (wabaName) => {
        if (!businessInfo) return;

        setLoading(true);
        try {
            const response = await fetch('/whatsapp/waba/create', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    business_id: businessInfo.business_id,
                    business_name: businessInfo.business_name,
                    waba_name: wabaName,
                }),
            });
            const data = await response.json();

            if (data.success) {
                setSuccess(true);
                setBusinessInfo(null);
                fetchWabas();
            } else {
                setError(data.error || 'Failed to create WABA');
            }
        } catch (err) {
            setError('Failed to create WABA');
        }
        setLoading(false);
    };

    return (
        <div className="max-w-4xl mx-auto p-6">
            <div className="bg-white rounded-lg shadow-md p-6">
                <h1 className="text-2xl font-bold mb-6">WhatsApp Business</h1>

                {error && (
                    <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
                        WhatsApp connected successfully!
                    </div>
                )}

                <div className="mb-6">
                    <button
                        onClick={handleConnectWhatsApp}
                        disabled={loading}
                        className="bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-6 rounded-lg disabled:opacity-50"
                    >
                        {loading ? 'Connecting...' : 'Connect WhatsApp'}
                    </button>
                </div>

                {businessInfo && (
                    <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                        <h3 className="font-semibold mb-2">Create WhatsApp Business Account</h3>
                        <p className="text-sm text-gray-600 mb-4">
                            Business: {businessInfo.business_name}
                        </p>
                        <input
                            type="text"
                            placeholder="Enter WABA Name"
                            className="w-full p-2 border rounded mb-2"
                            id="wabaNameInput"
                        />
                        <button
                            onClick={() => handleCreateWaba(document.getElementById('wabaNameInput').value)}
                            disabled={loading}
                            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded disabled:opacity-50"
                        >
                            Create WABA
                        </button>
                    </div>
                )}

                {wabas.length > 0 && (
                    <div className="mt-6">
                        <h2 className="text-xl font-semibold mb-4">Connected Accounts</h2>
                        <div className="grid gap-4">
                            {wabas.map((waba) => (
                                <div key={waba.id} className="border p-4 rounded-lg">
                                    <div className="flex justify-between items-center">
                                        <div>
                                            <h3 className="font-semibold">{waba.name}</h3>
                                            <p className="text-sm text-gray-600">ID: {waba.waba_id}</p>
                                            <p className="text-sm text-gray-600">Timezone: {waba.timezone_id}</p>
                                        </div>
                                        <div className="text-right">
                                            <span className={`px-2 py-1 rounded text-sm ${waba.is_token_expired ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'}`}>
                                                {waba.is_token_expired ? 'Token Expired' : 'Active'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default EmbeddedSignup;