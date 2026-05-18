import { Head, Link, useForm } from '@inertiajs/react';
import { useState } from 'react';

export default function Register() {
    const { data, setData, processing, errors, reset } = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
        tenant_name: '',
    });
    const [showPassword, setShowPassword] = useState(false);
    const [registerError, setRegisterError] = useState('');

    const submit = async (e) => {
        e.preventDefault();
        setRegisterError('');
        
        try {
            const response = await fetch('/api/auth/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                },
                body: JSON.stringify({
                    name: data.name,
                    email: data.email,
                    password: data.password,
                    password_confirmation: data.password_confirmation,
                    tenant_name: data.tenant_name,
                }),
            });
            
            const result = await response.json();
            
            if (result.success) {
                window.location.href = '/dashboard';
            } else {
                if (result.errors) {
                    const errorMessages = Object.values(result.errors).flat().join(', ');
                    setRegisterError(errorMessages);
                } else {
                    setRegisterError(result.error || result.message || 'Registration failed');
                }
            }
        } catch (err) {
            setRegisterError('An error occurred. Please try again.');
        }
    };

    const plans = [
        { name: 'Free', price: '$0', badge: null },
        { name: 'Starter', price: '$19/mo', badge: 'Popular' },
        { name: 'Pro', price: '$49/mo', badge: null },
    ];

    return (
        <>
            <Head title="Register - WA Dashboard" />
            
            {/* Background */}
            <div className="fixed inset-0 overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-green-900 via-green-800 to-emerald-900"></div>
                <div className="absolute inset-0 opacity-20">
                    <div className="floating-circle c1"></div>
                    <div className="floating-circle c2"></div>
                </div>
                <svg className="absolute inset-0 w-full h-full" xmlns="http://www.w3.org/2000/svg">
                    <defs>
                        <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.03)" strokeWidth="1"/>
                        </pattern>
                    </defs>
                    <rect width="100%" height="100%" fill="url(#grid)" />
                </svg>
            </div>

            {/* Nav */}
            <nav className="relative z-10 flex items-center justify-between px-8 py-6">
                <Link href="/" className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center">
                        <svg className="w-6 h-6 text-green-600" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.673.15-.197.297-.767.964-.94 1.164-.173.199-.347.223-.644.075-.197-.17-1.197-.768-2.283-1.519-1.39-.959-.897-1.654.197-2.229.323-.171.707-.371 1.519-.748 1.07.149 2.073.298 2.992.596.297.149.472.223.673.148.297-.149.767-.964 1.064-1.549.174-.347.347-.297.614-.223.495.149 1.792.744 2.283 1.519.347.498.496 1.123.496 1.441-.074.372-.496.867-1.064 1.519-.297.297-.446 1.044-.496 1.441-.075.595-.075.994-.075 1.441 0 .595.149 1.092.496 1.441.298.297 1.032 1.519 2.229 2.283.866.551 1.792.744 2.283.596.595-.149 1.232-.496 1.674-.744-.173-.223-.297-.496-.347-.768-.174-.595.075-1.232.496-1.764-.15-.223-.421-.496-.673-.768z"/>
                            <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm0 19.5c-4.142 0-7.5-3.358-7.5-7.5S7.858 4.5 12 4.5s7.5 3.358 7.5 7.5-3.358 7.5-7.5 7.5z"/>
                        </svg>
                    </div>
                    <span className="text-white text-xl font-bold">WA Dashboard</span>
                </Link>
                <Link href="/" className="text-white/80 hover:text-white transition">
                    ← Back to Home
                </Link>
            </nav>

            {/* Register Form */}
            <div className="relative z-10 flex min-h-[calc(100vh-80px)] items-center justify-center px-4 py-8">
                <div className="w-full max-w-lg">
                    <div className="bg-white/10 backdrop-blur-xl rounded-3xl p-8 shadow-2xl border border-white/10">
                        <div className="text-center mb-6">
                            <h1 className="text-3xl font-bold text-white mb-2">Create Account</h1>
                            <p className="text-green-100/70">Start your 14-day free trial</p>
                        </div>

                        {registerError && (
                            <div className="mb-6 p-4 bg-red-500/20 border border-red-500/30 rounded-xl text-red-300 text-sm">
                                {registerError}
                            </div>
                        )}

                        <form onSubmit={submit} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-green-100 mb-2">Your Name</label>
                                    <input
                                        type="text"
                                        value={data.name}
                                        onChange={(e) => setData('name', e.target.value)}
                                        className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-green-300/50 focus:outline-none focus:ring-2 focus:ring-green-400 focus:border-transparent transition"
                                        placeholder="John Doe"
                                        required
                                    />
                                    {errors.name && <p className="mt-1 text-red-400 text-xs">{errors.name}</p>}
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-green-100 mb-2">Organization Name</label>
                                    <input
                                        type="text"
                                        value={data.tenant_name}
                                        onChange={(e) => setData('tenant_name', e.target.value)}
                                        className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-green-300/50 focus:outline-none focus:ring-2 focus:ring-green-400 focus:border-transparent transition"
                                        placeholder="Acme Inc"
                                        required
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-green-100 mb-2">Email</label>
                                <input
                                    type="email"
                                    value={data.email}
                                    onChange={(e) => setData('email', e.target.value)}
                                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-green-300/50 focus:outline-none focus:ring-2 focus:ring-green-400 focus:border-transparent transition"
                                    placeholder="you@company.com"
                                    required
                                />
                                {errors.email && <p className="mt-1 text-red-400 text-xs">{errors.email}</p>}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-green-100 mb-2">Password</label>
                                <div className="relative">
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        value={data.password}
                                        onChange={(e) => setData('password', e.target.value)}
                                        className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-green-300/50 focus:outline-none focus:ring-2 focus:ring-green-400 focus:border-transparent transition pr-12"
                                        placeholder="Min. 8 characters"
                                        required
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-green-300/70 hover:text-white transition"
                                    >
                                        {showPassword ? (
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                                            </svg>
                                        ) : (
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                            </svg>
                                        )}
                                    </button>
                                </div>
                                {errors.password && <p className="mt-1 text-red-400 text-xs">{errors.password}</p>}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-green-100 mb-2">Confirm Password</label>
                                <input
                                    type="password"
                                    value={data.password_confirmation}
                                    onChange={(e) => setData('password_confirmation', e.target.value)}
                                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-green-300/50 focus:outline-none focus:ring-2 focus:ring-green-400 focus:border-transparent transition"
                                    placeholder="Confirm your password"
                                    required
                                />
                                {errors.password_confirmation && <p className="mt-1 text-red-400 text-xs">{errors.password_confirmation}</p>}
                            </div>

                            {/* Plan Selection */}
                            <div>
                                <label className="block text-sm font-medium text-green-100 mb-3">Choose Plan</label>
                                <div className="grid grid-cols-3 gap-2">
                                    {plans.map((plan, i) => (
                                        <div key={i} className={`relative p-3 rounded-xl border cursor-pointer transition ${i === 1 ? 'border-green-500 bg-green-500/20' : 'border-white/20 bg-white/5 hover:bg-white/10'}`}>
                                            {plan.badge && (
                                                <div className="absolute -top-2 left-1/2 -translate-x-1/2 bg-green-500 text-white text-xs px-2 py-0.5 rounded-full">
                                                    {plan.badge}
                                                </div>
                                            )}
                                            <div className="text-center">
                                                <p className="font-medium text-white">{plan.name}</p>
                                                <p className="text-green-300 text-sm">{plan.price}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={processing}
                                className="w-full py-4 bg-green-500 hover:bg-green-400 text-white font-bold rounded-xl transition-all transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {processing ? (
                                    <span className="flex items-center justify-center gap-2">
                                        <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                                        </svg>
                                        Creating account...
                                    </span>
                                ) : 'Start Free Trial'}
                            </button>

                            <p className="text-center text-green-100/50 text-xs">
                                By signing up, you agree to our Terms of Service and Privacy Policy
                            </p>
                        </form>

                        <div className="mt-6 text-center">
                            <p className="text-green-100/70">
                                Already have an account?{' '}
                                <Link href="/login" className="text-white font-medium hover:text-green-300 transition">
                                    Sign in
                                </Link>
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <style>{`
                @keyframes float {
                    0%, 100% { transform: translateY(0px) rotate(0deg); }
                    50% { transform: translateY(-20px) rotate(5deg); }
                }
                .floating-circle {
                    position: absolute;
                    border-radius: 50%;
                    background: rgba(255, 255, 255, 0.05);
                    animation: float 8s ease-in-out infinite;
                }
                .floating-circle.c1 { width: 200px; height: 200px; top: 20%; left: 10%; animation-delay: 0s; }
                .floating-circle.c2 { width: 150px; height: 150px; bottom: 30%; right: 10%; animation-delay: -2s; }
            `}</style>
        </>
    );
}