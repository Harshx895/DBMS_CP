import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000/api';
const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const s = localStorage.getItem('wms_user');
    return s ? JSON.parse(s) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('wms_token'));

  useEffect(() => {
    if (token) axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    else delete axios.defaults.headers.common['Authorization'];
  }, [token]);

  const login = async (email, password) => {
    try {
      const res = await axios.post(`${API}/login`, { email, password });
      setUser(res.data.user);
      setToken(res.data.token);
      localStorage.setItem('wms_user', JSON.stringify(res.data.user));
      localStorage.setItem('wms_token', res.data.token);
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e.response?.data?.error || 'Login failed' };
    }
  };

  const logout = () => {
    setUser(null); setToken(null);
    localStorage.removeItem('wms_user');
    localStorage.removeItem('wms_token');
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
export { API };
