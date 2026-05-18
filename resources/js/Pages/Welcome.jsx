import { Head, Link } from '@inertiajs/react';
import { useState, useEffect } from 'react';

export default function Welcome({ auth }) {
    const [scrolled, setScrolled] = useState(false);
    const [featuresVisible, setFeaturesVisible] = useState(false);
    const [pricingVisible, setPricingVisible] = useState(false);

    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 50);
            
            const featuresSection = document.getElementById('features');
            if (featuresSection) {
                const rect = featuresSection.getBoundingClientRect();
                setFeaturesVisible(rect.top < window.innerHeight * 0.8);
            }
            
            const pricingSection = document.getElementById('pricing');
            if (pricingSection) {
                const rect = pricingSection.getBoundingClientRect();
                setPricingVisible(rect.top < window.innerHeight * 0.8);
            }
        };

        window.addEventListener('scroll', handleScroll);
        handleScroll();
        
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    const features = [
        { icon: '💬', title: 'Real-time Messaging', desc: 'Instant WhatsApp messaging with customers' },
        { icon: '📊', title: 'Advanced Analytics', desc: 'Track messages, conversations & performance' },
        { icon: '📝', title: 'Template Management', desc: 'Create & manage message templates easily' },
        { icon: '👥', title: 'Contact Management', desc: 'Organize and segment your contacts' },
        { icon: '🔗', title: 'API Access', desc: 'Integrate with your existing systems' },
        { icon: '🔔', title: 'Webhooks', desc: 'Real-time notifications for events' },
    ];

    const plans = [
        { name: 'Free', price: '$0', period: 'forever', features: ['1 User', '1 WhatsApp Account', '100 Messages/mo', 'Basic Support'], popular: false },
        { name: 'Starter', price: '$19', period: '/month', features: ['3 Users', '2 WhatsApp Accounts', '1,000 Messages/mo', 'Priority Support', 'API Access'], popular: true },
        { name: 'Professional', price: '$49', period: '/month', features: ['10 Users', '5 WhatsApp Accounts', '10,000 Messages/mo', '24/7 Support', 'API + Webhooks', 'Multiple Numbers'], popular: false },
        { name: 'Enterprise', price: '$199', period: '/month', features: ['Unlimited Users', 'Unlimited Accounts', 'Unlimited Messages', 'Dedicated Support', 'Custom Integrations', 'SLA Guarantee'], popular: false },
    ];

    return (
        <>
            <Head title="WhatsApp SaaS - Business Messaging Platform" />
            
            {/* Animated Background */}
            <div className="fixed inset-0 overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-green-900 via-green-800 to-emerald-900"></div>
                <div className="absolute inset-0 opacity-30">
                    <div className="floating-circle c1"></div>
                    <div className="floating-circle c2"></div>
                    <div className="floating-circle c3"></div>
                </div>
                <svg className="absolute inset-0 w-full h-full" xmlns="http://www.w3.org/2000/svg">
                    <defs>
                        <pattern id="grid" width="60" height="60" patternUnits="userSpaceOnUse">
                            <path d="M 60 0 L 0 0 0 60" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="1"/>
                        </pattern>
                    </defs>
                    <rect width="100%" height="100%" fill="url(#grid)" />
                </svg>
            </div>

            {/* Navigation */}
            <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled ? 'bg-green-900/95 backdrop-blur-lg shadow-lg' : 'bg-transparent'}`}>
                <div className="max-w-7xl mx-auto px-6 py-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center">
                                <svg className="w-6 h-6 text-green-600" fill="currentColor" viewBox="0 0 24 24">
                                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.673.15-.197.297-.767.964-.94 1.164-.173.199-.347.223-.644.075-.197-.17-1.197-.768-2.283-1.519-1.39-.959-.897-1.654.197-2.229.323-.171.707-.371 1.519-.748 1.07.149 2.073.298 2.992.596.297.149.472.223.673.148.297-.149.767-.964 1.064-1.549.174-.347.347-.297.614-.223.495.149 1.792.744 2.283 1.519.347.498.496 1.123.496 1.441-.074.372-.496.867-1.064 1.519-.297.297-.446 1.044-.496 1.441-.075.595-.075.994-.075 1.441 0 .595.149 1.092.496 1.441.298.297 1.032 1.519 2.229 2.283.866.551 1.792.744 2.283.596.595-.149 1.232-.496 1.674-.744-.173-.223-.297-.496-.347-.768-.174-.595.075-1.232.496-1.764-.15-.223-.421-.496-.673-.768z"/>
                                    <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm0 19.5c-4.142 0-7.5-3.358-7.5-7.5S7.858 4.5 12 4.5s7.5 3.358 7.5 7.5-3.358 7.5-7.5 7.5z"/>
                                </svg>
                            </div>
                            <span className="text-white text-xl font-bold">WA Dashboard</span>
                        </div>
                        <div className="hidden md:flex items-center gap-8">
                            <a href="#features" className="text-white/80 hover:text-white transition">Features</a>
                            <a href="#pricing" className="text-white/80 hover:text-white transition">Pricing</a>
                            {auth.user ? (
                                <Link href="/dashboard" className="bg-white text-green-800 px-5 py-2 rounded-full font-medium hover:bg-green-50 transition">
                                    Dashboard
                                </Link>
                            ) : (
                                <>
                                    <Link href="/login" className="text-white font-medium hover:text-white/80 transition">Login</Link>
                                    <Link href="/register" className="bg-white text-green-800 px-5 py-2 rounded-full font-medium hover:bg-green-50 transition">
                                        Get Started
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </nav>

            {/* Hero Section */}
            <section className="relative min-h-screen flex items-center justify-center pt-20">
                <div className="relative z-10 max-w-5xl mx-auto px-6 text-center">
                    <div className="hero-badge mb-6">
                        <span className="bg-green-500/20 text-green-300 px-4 py-1 rounded-full text-sm font-medium border border-green-500/30">
                            🚀 Multi-tenant WhatsApp Platform
                        </span>
                    </div>
                    
                    <h1 className="hero-title text-5xl md:text-7xl font-bold text-white mb-6 leading-tight">
                        Connect with customers
                        <br />
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-green-300 to-emerald-300">
                            like never before
                        </span>
                    </h1>
                    
                    <p className="hero-subtitle text-xl text-green-100/80 mb-10 max-w-2xl mx-auto">
                        Powerful WhatsApp Business messaging. Manage contacts, send messages, 
                        track analytics, and grow your business with our all-in-one platform.
                    </p>
                    
                    <div className="hero-buttons flex flex-col sm:flex-row items-center justify-center gap-4">
                        {auth.user ? (
                            <Link href="/dashboard" className="group bg-white text-green-800 px-8 py-4 rounded-full font-bold text-lg hover:bg-green-50 transition-all transform hover:scale-105">
                                Go to Dashboard
                                <span className="inline-block ml-2 transition-transform group-hover:translate-x-1">→</span>
                            </Link>
                        ) : (
                            <>
                                <Link href="/register" className="group bg-white text-green-800 px-8 py-4 rounded-full font-bold text-lg hover:bg-green-50 transition-all transform hover:scale-105 shadow-lg">
                                    Start Free Trial
                                    <span className="inline-block ml-2 transition-transform group-hover:translate-x-1">→</span>
                                </Link>
                                <Link href="/login" className="text-white border border-white/30 px-8 py-4 rounded-full font-medium hover:bg-white/10 transition">
                                    Sign In
                                </Link>
                            </>
                        )}
                    </div>

                    {/* Floating WhatsApp Animation */}
                    <div className="hero-phone mt-16">
                        <div className="phone-mockup">
                            <div className="phone-notch"></div>
                            <div className="phone-screen">
                                <div className="chat-bubble received">Hey! I'd like to know more about your services.</div>
                                <div className="chat-bubble sent">Of course! I'd be happy to help. What would you like to know?</div>
                                <div className="chat-bubble received typed">Great! Let me ask...</div>
                                <div className="typing-indicator">
                                    <span></span><span></span><span></span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Scroll Indicator */}
                <div className="absolute bottom-10 left-1/2 -translate-x-1/2 animate-bounce">
                    <svg className="w-6 h-6 text-white/50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                    </svg>
                </div>
            </section>

            {/* Features Section */}
            <section id="features" className="relative py-24 bg-white">
                <div className="max-w-7xl mx-auto px-6">
                    <div className="text-center mb-16">
                        <h2 className="text-4xl font-bold text-gray-900 mb-4">
                            Everything you need to
                            <span className="text-green-600"> succeed</span>
                        </h2>
                        <p className="text-xl text-gray-600 max-w-2xl mx-auto">
                            All the tools to manage your WhatsApp business communications effectively
                        </p>
                    </div>

                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {features.map((feature, i) => (
                            <div 
                                key={i}
                                className={`feature-card group p-8 rounded-2xl bg-gray-50 hover:bg-green-50 transition-all duration-500 ${featuresVisible ? 'visible' : ''}`}
                                style={{ transitionDelay: `${i * 100}ms` }}
                            >
                                <div className="w-14 h-14 bg-green-100 rounded-xl flex items-center justify-center text-2xl mb-4 group-hover:scale-110 transition-transform">
                                    {feature.icon}
                                </div>
                                <h3 className="text-xl font-bold text-gray-900 mb-2">{feature.title}</h3>
                                <p className="text-gray-600">{feature.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Stats Section */}
            <section className="relative py-20 bg-gradient-to-r from-green-600 to-emerald-600">
                <div className="max-w-7xl mx-auto px-6">
                    <div className="grid md:grid-cols-4 gap-8 text-center">
                        <div className="stat-item">
                            <div className="text-4xl font-bold text-white mb-2">10K+</div>
                            <div className="text-green-100">Active Users</div>
                        </div>
                        <div className="stat-item">
                            <div className="text-4xl font-bold text-white mb-2">1M+</div>
                            <div className="text-green-100">Messages Sent</div>
                        </div>
                        <div className="stat-item">
                            <div className="text-4xl font-bold text-white mb-2">50K+</div>
                            <div className="text-green-100">Conversations</div>
                        </div>
                        <div className="stat-item">
                            <div className="text-4xl font-bold text-white mb-2">99.9%</div>
                            <div className="text-green-100">Uptime</div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Pricing Section */}
            <section id="pricing" className="relative py-24 bg-gray-50">
                <div className="max-w-7xl mx-auto px-6">
                    <div className="text-center mb-16">
                        <h2 className="text-4xl font-bold text-gray-900 mb-4">
                            Simple, transparent <span className="text-green-600">pricing</span>
                        </h2>
                        <p className="text-xl text-gray-600">
                            Choose the plan that fits your business needs
                        </p>
                    </div>

                    <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                        {plans.map((plan, i) => (
                            <div 
                                key={i}
                                className={`pricing-card relative p-8 rounded-2xl bg-white ${plan.popular ? 'ring-2 ring-green-500 shadow-xl scale-105' : 'shadow-lg'} ${pricingVisible ? 'visible' : ''}`}
                                style={{ transitionDelay: `${i * 100}ms` }}
                            >
                                {plan.popular && (
                                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-green-500 text-white px-4 py-1 rounded-full text-sm font-medium">
                                        Most Popular
                                    </div>
                                )}
                                <h3 className="text-xl font-bold text-gray-900 mb-2">{plan.name}</h3>
                                <div className="flex items-baseline mb-6">
                                    <span className="text-4xl font-bold text-gray-900">{plan.price}</span>
                                    <span className="text-gray-500 ml-1">{plan.period}</span>
                                </div>
                                <ul className="space-y-3 mb-8">
                                    {plan.features.map((feature, j) => (
                                        <li key={j} className="flex items-center gap-2 text-gray-600">
                                            <svg className="w-5 h-5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                            </svg>
                                            {feature}
                                        </li>
                                    ))}
                                </ul>
                                <button className={`w-full py-3 rounded-lg font-medium transition ${plan.popular ? 'bg-green-500 text-white hover:bg-green-600' : 'bg-gray-100 text-gray-900 hover:bg-gray-200'}`}>
                                    Get Started
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* CTA Section */}
            <section className="relative py-24 bg-gradient-to-r from-green-800 to-emerald-800">
                <div className="max-w-4xl mx-auto px-6 text-center">
                    <h2 className="text-4xl font-bold text-white mb-6">
                        Ready to transform your business?
                    </h2>
                    <p className="text-xl text-green-100 mb-8">
                        Join thousands of businesses already using our platform
                    </p>
                    <Link href="/register" className="inline-block bg-white text-green-800 px-10 py-4 rounded-full font-bold text-lg hover:bg-green-50 transition-all transform hover:scale-105 shadow-lg">
                        Start Your Free Trial
                    </Link>
                </div>
            </section>

            {/* Footer */}
            <footer className="relative py-12 bg-gray-900">
                <div className="max-w-7xl mx-auto px-6">
                    <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
                                <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.673.15-.197.297-.767.964-.94 1.164-.173.199-.347.223-.644.075-.197-.17-1.197-.768-2.283-1.519-1.39-.959-.897-1.654.197-2.229.323-.171.707-.371 1.519-.748 1.07.149 2.073.298 2.992.596.297.149.472.223.673.148.297-.149.767-.964 1.064-1.549.174-.347.347-.297.614-.223.495.149 1.792.744 2.283 1.519.347.498.496 1.123.496 1.441-.074.372-.496.867-1.064 1.519-.297.297-.446 1.044-.496 1.441-.075.595-.075.994-.075 1.441 0 .595.149 1.092.496 1.441.298.297 1.032 1.519 2.229 2.283.866.551 1.792.744 2.283.596.595-.149 1.232-.496 1.674-.744-.173-.223-.297-.496-.347-.768-.174-.595.075-1.232.496-1.764-.15-.223-.421-.496-.673-.768z"/>
                                    <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm0 19.5c-4.142 0-7.5-3.358-7.5-7.5S7.858 4.5 12 4.5s7.5 3.358 7.5 7.5-3.358 7.5-7.5 7.5z"/>
                                </svg>
                            </div>
                            <span className="text-white font-bold">WA Dashboard</span>
                        </div>
                        <p className="text-gray-400 text-sm">© 2024 WA Dashboard. All rights reserved.</p>
                    </div>
                </div>
            </footer>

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
                .floating-circle.c1 { width: 300px; height: 300px; top: 10%; left: 10%; animation-delay: 0s; }
                .floating-circle.c2 { width: 200px; height: 200px; top: 60%; right: 15%; animation-delay: -2s; }
                .floating-circle.c3 { width: 150px; height: 150px; bottom: 20%; left: 30%; animation-delay: -4s; }
                
                .hero-title {
                    animation: fadeInUp 1s ease-out;
                }
                .hero-subtitle {
                    animation: fadeInUp 1s ease-out 0.2s backwards;
                }
                .hero-buttons {
                    animation: fadeInUp 1s ease-out 0.4s backwards;
                }
                .hero-badge {
                    animation: fadeInUp 1s ease-out 0.1s backwards;
                }
                .hero-phone {
                    animation: fadeInUp 1s ease-out 0.6s backwards;
                }
                
                @keyframes fadeInUp {
                    from { opacity: 0; transform: translateY(30px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                
                .phone-mockup {
                    width: 280px;
                    height: 500px;
                    background: #1a1a1a;
                    border-radius: 40px;
                    margin: 0 auto;
                    padding: 12px;
                    box-shadow: 0 50px 100px rgba(0, 0, 0, 0.5);
                }
                .phone-notch {
                    width: 120px;
                    height: 25px;
                    background: #1a1a1a;
                    border-radius: 20px;
                    margin: 0 auto 15px;
                }
                .phone-screen {
                    background: #262626;
                    border-radius: 25px;
                    padding: 15px;
                    height: calc(100% - 40px);
                    overflow: hidden;
                }
                .chat-bubble {
                    max-width: 80%;
                    padding: 10px 14px;
                    border-radius: 18px;
                    margin-bottom: 8px;
                    font-size: 13px;
                    line-height: 1.4;
                }
                .chat-bubble.received {
                    background: #3a3a3a;
                    color: #fff;
                    border-bottom-left-radius: 4px;
                    align-self: flex-start;
                }
                .chat-bubble.sent {
                    background: #25D366;
                    color: #fff;
                    border-bottom-right-radius: 4px;
                    align-self: flex-end;
                    margin-left: auto;
                }
                .chat-bubble.typed {
                    background: #404040;
                    color: #999;
                }
                .typing-indicator {
                    display: flex;
                    gap: 4px;
                    padding: 10px;
                    background: #3a3a3a;
                    border-radius: 18px;
                    width: fit-content;
                }
                .typing-indicator span {
                    width: 8px;
                    height: 8px;
                    background: #999;
                    border-radius: 50%;
                    animation: typing 1.4s infinite;
                }
                .typing-indicator span:nth-child(2) { animation-delay: 0.2s; }
                .typing-indicator span:nth-child(3) { animation-delay: 0.4s; }
                
                @keyframes typing {
                    0%, 100% { transform: translateY(0); opacity: 0.5; }
                    50% { transform: translateY(-5px); opacity: 1; }
                }
                
                .feature-card, .stat-item, .pricing-card {
                    opacity: 0;
                    transform: translateY(30px);
                }
                .feature-card.visible, .stat-item.visible, .pricing-card.visible {
                    animation: fadeInUp 0.6s ease-out forwards;
                }
            `}</style>
        </>
    );
}