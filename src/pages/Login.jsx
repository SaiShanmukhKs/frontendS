import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShoppingCart, LogIn } from 'lucide-react';
import api from '../api';
import { AuthContext } from '../context/AuthContext';

const Login = () => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const { login } = useContext(AuthContext);
    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            const res = await api.post('/auth/login', { username, password });
            login(res.data.token, res.data.upiId, res.data.merchantName);
            navigate('/');
        } catch (err) {
            setError(err.response?.data?.message || 'Login failed');
        } finally {
            setLoading(false);
        }
    };

    const handleSetup = async () => {
        try {
            await api.post('/auth/setup');
            alert('Default admin created (admin/admin123). Please login.');
        } catch (err) {
            alert(err.response?.data?.message || 'Setup failed');
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-dark-900 p-4">
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-[20%] -left-[10%] w-[50%] h-[50%] bg-primary-500/10 rounded-full blur-[120px]"></div>
                <div className="absolute top-[60%] -right-[10%] w-[40%] h-[50%] bg-primary-600/10 rounded-full blur-[100px]"></div>
            </div>

            <div className="glass-panel w-full max-w-md p-8 relative z-10 animate-in zoom-in-95 duration-700">
                <div className="flex flex-col items-center mb-8">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center shadow-lg shadow-primary-500/30 mb-4">
                        <ShoppingCart size={32} className="text-white" />
                    </div>
                    <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
                        SuperManage PRO
                    </h1>
                    <p className="text-slate-400 text-sm mt-1">Sign in to your dashboard</p>
                </div>

                {error && (
                    <div className="bg-rose-500/10 border border-rose-500/30 text-rose-500 text-sm p-3 rounded-lg mb-6 text-center">
                        {error}
                    </div>
                )}

                <form onSubmit={handleLogin} className="space-y-6">
                    <div>
                        <label className="block text-sm font-medium text-slate-400 mb-2">Username</label>
                        <input
                            type="text"
                            required
                            className="input-field w-full py-3"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            placeholder="Enter username"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-400 mb-2">Password</label>
                        <input
                            type="password"
                            required
                            className="input-field w-full py-3"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••"
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={loading}
                        className="btn-primary w-full py-3 flex items-center justify-center gap-2 text-lg disabled:opacity-50"
                    >
                        {loading ? 'Signing in...' : (
                            <>
                                <LogIn size={20} />
                                Sign In
                            </>
                        )}
                    </button>
                </form>

                <div className="mt-8 pt-6 border-t border-dark-700 text-center">
                    <p className="text-sm text-slate-500">
                        First time installation?
                        <button onClick={handleSetup} className="text-primary-500 hover:text-primary-400 ml-2 font-medium transition-colors">
                            Run Setup
                        </button>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Login;
