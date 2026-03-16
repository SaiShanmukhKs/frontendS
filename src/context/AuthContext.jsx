import React, { createContext, useState, useEffect } from 'react';
import { jwtDecode } from 'jwt-decode';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (token) {
            try {
                const decoded = jwtDecode(token);
                if (decoded.exp * 1000 < Date.now()) {
                    localStorage.removeItem('token');
                    setUser(null);
                } else {
                    setUser({
                        ...decoded,
                        upiId: localStorage.getItem('upiId'),
                        merchantName: localStorage.getItem('merchantName')
                    });
                }
            } catch (err) {
                localStorage.removeItem('token');
            }
        }
        setLoading(false);
    }, []);

    const login = (token, upiId, merchantName) => {
        localStorage.setItem('token', token);
        localStorage.setItem('upiId', upiId || '');
        localStorage.setItem('merchantName', merchantName || '');
        const decoded = jwtDecode(token);
        setUser({ ...decoded, upiId, merchantName });
    };

    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('upiId');
        localStorage.removeItem('merchantName');
        setUser(null);
    };

    const updateProfileContext = (upiId, merchantName) => {
        localStorage.setItem('upiId', upiId);
        localStorage.setItem('merchantName', merchantName);
        setUser(prev => ({ ...prev, upiId, merchantName }));
    };

    return (
        <AuthContext.Provider value={{ user, login, logout, updateProfileContext, loading }}>
            {children}
        </AuthContext.Provider>
    );
};
