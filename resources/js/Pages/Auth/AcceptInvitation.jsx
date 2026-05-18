import { useState } from 'react';
import { usePage, useForm } from '@inertiajs/react';
import GuestLayout from '@/Layouts/GuestLayout';

export default function AcceptInvitation() {
    const { props } = usePage();
    const { error, token, email } = props;

    const [form, setForm] = useState({
        name: '',
        password: '',
        password_confirmation: '',
    });
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState(null);
    const [success, setSuccess] = useState(false);

    if (error) {
        return (
            <GuestLayout>
                <div className="max-w-md mx-auto mt-20 bg-white p-8 rounded-2xl shadow-sm border border-gray-100 text-center">
                    <div className="text-6xl mb-4">😕</div>
                    <h1 className="text-xl font-bold mb-2">Invalid Invitation</h1>
                    <p className="text-gray-600">{error}</p>
                </div>
            </GuestLayout>
        );
    }

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setMessage(null);

        if (form.password !== form.password_confirmation) {
            setMessage({ type: 'error', text: 'Passwords do not match' });
            setSaving(false);
            return;
        }

        try {
            const res = await fetch('/api/accept-invitation', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...form, token }),
            });
            const data = await res.json();
            if (data.success) {
                setSuccess(true);
                window.location.href = '/dashboard';
            } else {
                setMessage({ type: 'error', text: data.error || 'Failed to accept invitation' });
            }
        } catch (err) {
            setMessage({ type: 'error', text: 'Failed to accept invitation' });
        }
        setSaving(false);
    };

    if (success) {
        return (
            <GuestLayout>
                <div className="max-w-md mx-auto mt-20 bg-white p-8 rounded-2xl shadow-sm border border-gray-100 text-center">
                    <div className="text-6xl mb-4">🎉</div>
                    <h1 className="text-xl font-bold mb-2">Welcome Aboard!</h1>
                    <p className="text-gray-600">Redirecting to dashboard...</p>
                </div>
            </GuestLayout>
        );
    }

    return (
        <GuestLayout>
            <div className="max-w-md mx-auto mt-20">
                <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
                    <h1 className="text-2xl font-bold mb-2">Accept Invitation</h1>
                    <p className="text-gray-600 mb-6">
                        You've been invited to join as <strong>{email}</strong>. Set up your account below.
                    </p>

                    {message && (
                        <div className={`mb-4 p-3 rounded ${message.type === 'error' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                            {message.text}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                            <input
                                type="text"
                                required
                                value={form.name}
                                onChange={e => setForm({...form, name: e.target.value})}
                                className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                            <input
                                type="password"
                                required
                                minLength={8}
                                value={form.password}
                                onChange={e => setForm({...form, password: e.target.value})}
                                className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Confirm Password</label>
                            <input
                                type="password"
                                required
                                value={form.password_confirmation}
                                onChange={e => setForm({...form, password_confirmation: e.target.value})}
                                className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={saving}
                            className="w-full py-3 bg-green-500 text-white font-medium rounded-lg hover:bg-green-600 disabled:opacity-50"
                        >
                            {saving ? 'Setting up...' : 'Accept Invitation & Join'}
                        </button>
                    </form>
                </div>
            </div>
        </GuestLayout>
    );
}
