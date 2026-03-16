import React, { useState, useEffect, useContext } from 'react';
import { User, ShieldCheck, QrCode } from 'lucide-react';
import api from '../api';
import { AuthContext } from '../context/AuthContext';

const Profile = () => {
    const { user, updateProfileContext } = useContext(AuthContext);
    const [formData, setFormData] = useState({ upiId: '', merchantName: '' });
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState('');

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const res = await api.get('/auth/profile', {
                    headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
                });
                setFormData({
                    upiId: res.data.upiId || '',
                    merchantName: res.data.merchantName || ''
                });
            } catch (error) {
                console.error("Failed to fetch profile");
            }
        };
        fetchProfile();
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setSuccess('');
        try {
            await api.put('/auth/profile', formData, {
                headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
            });
            updateProfileContext(formData.upiId, formData.merchantName);
            setSuccess('Profile updated successfully!');
            setTimeout(() => setSuccess(''), 3000);
        } catch (error) {
            alert("Update failed");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-3xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="mb-8">
                <h2 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
                    Store Profile Settings
                </h2>
                <p className="text-slate-400 mt-1">Configure your receiving payment details and store information.</p>
            </div>

            <div className="glass-panel p-8">
                <div className="flex items-center gap-4 mb-8 pb-8 border-b border-dark-700">
                    <div className="w-16 h-16 rounded-full bg-dark-700 flex items-center justify-center border-2 border-primary-500">
                        <User size={32} className="text-primary-500" />
                    </div>
                    <div>
                        <h3 className="text-xl font-bold text-slate-200">Administrator</h3>
                        <p className="text-primary-500 font-mono text-sm flex items-center gap-1 mt-1">
                            <ShieldCheck size={14} /> Full Access
                        </p>
                    </div>
                </div>

                {success && (
                    <div className="mb-6 p-4 rounded-xl bg-primary-500/10 border border-primary-500/30 text-primary-400 font-medium text-center">
                        {success}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="space-y-4">
                        <h4 className="text-lg font-bold text-slate-300 flex items-center gap-2">
                            <QrCode size={20} className="text-slate-400" />
                            UPI Receipt Configuration
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-medium text-slate-400 mb-2">Store / Merchant Name</label>
                                <input
                                    type="text"
                                    className="input-field w-full"
                                    value={formData.merchantName}
                                    onChange={(e) => setFormData({ ...formData, merchantName: e.target.value })}
                                    placeholder="e.g. SuperManage Market"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-400 mb-2">UPI ID (VPA)</label>
                                <input
                                    type="text"
                                    className="input-field w-full font-mono"
                                    value={formData.upiId}
                                    onChange={(e) => setFormData({ ...formData, upiId: e.target.value })}
                                    placeholder="e.g. storename@okicici"
                                />
                            </div>
                        </div>
                        <p className="text-sm text-slate-500 mt-2">
                            This UPI ID will be used to automatically generate dynamic payment QR codes for your customers at checkout.
                        </p>
                    </div>

                    <div className="pt-6 border-t border-dark-700 flex justify-end">
                        <button type="submit" disabled={loading} className="btn-primary">
                            {loading ? 'Saving...' : 'Save Profile Settings'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default Profile;
