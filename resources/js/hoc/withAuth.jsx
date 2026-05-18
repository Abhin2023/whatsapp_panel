import React from 'react';

const withAuth = (Component) => {
    const wrapped = ({ ...props }) => {
        const [auth, setAuth] = React.useState({
            user: null,
            tenant: null,
            loading: true,
            initialized: false,
        });

        React.useEffect(() => {
            checkAuth();
        }, []);

        const checkAuth = async () => {
            try {
                const res = await fetch('/api/auth/me');
                const data = await res.json();
                if (data.success) {
                    setAuth({
                        user: data.user,
                        tenant: data.tenant,
                        subscription: data.subscription,
                        loading: false,
                        initialized: true,
                    });
                } else {
                    setAuth({ ...auth, loading: false, initialized: true });
                }
            } catch (e) {
                setAuth({ ...auth, loading: false, initialized: true });
            }
        };

        const login = async (email, password, remember = false) => {
            try {
                const res = await fetch('/api/auth/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password, remember }),
                });
                const data = await res.json();
                if (data.success) {
                    setAuth({
                        user: data.user,
                        tenant: { id: data.user.tenant_id },
                        loading: false,
                        initialized: true,
                    });
                    return { success: true };
                }
                return { success: false, error: data.message };
            } catch (e) {
                return { success: false, error: e.message };
            }
        };

        const logout = async () => {
            await fetch('/api/auth/logout', { method: 'POST' });
            setAuth({
                user: null,
                tenant: null,
                loading: false,
                initialized: true,
            });
            window.location.href = '/';
        };

        const register = async (data) => {
            try {
                const res = await fetch('/api/auth/register', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data),
                });
                const result = await res.json();
                if (result.success) {
                    setAuth({
                        user: result.user,
                        tenant: { id: result.user.tenant_id },
                        loading: false,
                        initialized: true,
                    });
                    return { success: true };
                }
                return { success: false, error: result.error };
            } catch (e) {
                return { success: false, error: e.message };
            }
        };

        const authData = {
            ...auth,
            checkAuth,
            login,
            logout,
            register,
            isAdmin: auth.user?.role === 'admin' || auth.user?.role === 'super_admin',
            isSuperAdmin: auth.user?.role === 'super_admin',
            isAuthenticated: !!auth.user,
        };

        if (!auth.initialized || auth.loading) {
            return (
                <div className="flex items-center justify-center min-h-screen">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500"></div>
                </div>
            );
        }

        return <Component {...props} auth={authData} />;
    };
    wrapped.displayName = `withAuth(${Component.displayName || Component.name})`;
    return wrapped;
};

export default withAuth;