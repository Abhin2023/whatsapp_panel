import { Head, Link, useForm } from '@inertiajs/react';
import { useState } from 'react';

export default function Login({ status, canResetPassword }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
    });
    const [showPassword, setShowPassword] = useState(false);
    const [loginError, setLoginError] = useState('');

    const submit = async (e) => {
        e.preventDefault();
        setLoginError('');
        
        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                },
                body: JSON.stringify({
                    email: data.email,
                    password: data.password,
                    remember: data.remember,
                }),
            });
            
            const result = await response.json();
            
            if (result.success) {
                window.location.href = '/dashboard';
            } else {
                if (result.errors) {
                    const errorMessages = Object.values(result.errors).flat().join(', ');
                    setLoginError(errorMessages);
                } else {
                    setLoginError(result.message || result.error || 'Login failed');
                }
            }
        } catch (err) {
            setLoginError('An error occurred. Please try again.');
        }
    };

    return (
        <>
            <Head title="Login - WA Dashboard" />
            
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

            {/* Login Form */}
            <div className="relative z-10 flex min-h-[calc(100vh-80px)] items-center justify-center px-4">
                <div className="w-full max-w-md">
                    <div className="bg-white/10 backdrop-blur-xl rounded-3xl p-8 shadow-2xl border border-white/10">
                        <div className="text-center mb-8">
                            <h1 className="text-3xl font-bold text-white mb-2">Welcome Back</h1>
                            <p className="text-green-100/70">Sign in to continue to your dashboard</p>
                        </div>

                        {status && (
                            <div className="mb-6 p-4 bg-green-500/20 border border-green-500/30 rounded-xl text-green-300 text-sm">
                                {status}
                            </div>
                        )}

                        {loginError && (
                            <div className="mb-6 p-4 bg-red-500/20 border border-red-500/30 rounded-xl text-red-300 text-sm">
                                {loginError}
                            </div>
                        )}

                        <form onSubmit={submit} className="space-y-5">
                            <div>
                                <label className="block text-sm font-medium text-green-100 mb-2">Email</label>
                                <input
                                    type="email"
                                    value={data.email}
                                    onChange={(e) => setData('email', e.target.value)}
                                    className="w-full px-5 py-4 bg-white/10 border border-white/20 rounded-xl text-white placeholder-green-300/50 focus:outline-none focus:ring-2 focus:ring-green-400 focus:border-transparent transition"
                                    placeholder="you@example.com"
                                    required
                                />
                                {errors.email && (
                                    <p className="mt-2 text-red-400 text-sm">{errors.email}</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-green-100 mb-2">Password</label>
                                <div className="relative">
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        value={data.password}
                                        onChange={(e) => setData('password', e.target.value)}
                                        className="w-full px-5 py-4 bg-white/10 border border-white/20 rounded-xl text-white placeholder-green-300/50 focus:outline-none focus:ring-2 focus:ring-green-400 focus:border-transparent transition pr-14"
                                        placeholder="••••••••"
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
                                {errors.password && (
                                    <p className="mt-2 text-red-400 text-sm">{errors.password}</p>
                                )}
                            </div>

                            <div className="flex items-center justify-between">
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={data.remember}
                                        onChange={(e) => setData('remember', e.target.checked)}
                                        className="w-4 h-4 rounded border-white/30 bg-white/10 text-green-500 focus:ring-green-400 focus:ring-offset-0"
                                    />
                                    <span className="text-green-100/70 text-sm">Remember me</span>
                                </label>
                                {canResetPassword && (
                                    <Link href="/forgot-password" className="text-green-300 hover:text-white text-sm transition">
                                        Forgot password?
                                    </Link>
                                )}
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
                                        Signing in...
                                    </span>
                                ) : 'Sign In'}
                            </button>
                        </form>

                        <div className="mt-8 text-center">
                            <p className="text-green-100/70">
                                Don't have an account?{' '}
                                <Link href="/register" className="text-white font-medium hover:text-green-300 transition">
                                    Create one now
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