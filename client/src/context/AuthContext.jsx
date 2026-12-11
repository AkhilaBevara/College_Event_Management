import { createContext, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/services';
import { clearAuthToken, setAuthToken } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    try {
      const res = await authApi.me();
      setUser(res.data?.data?.user || null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = async (credentials) => {
    const res = await authApi.login(credentials);
    const loggedUser = res.data?.data?.user;
    if (res.data?.data?.token) {
      setAuthToken(res.data.data.token);
    }
    setUser(loggedUser);
    return loggedUser;
  };

  const register = async (payload) => {
    const res = await authApi.register(payload);
    const createdUser = res.data?.data?.user;
    if (res.data?.data?.token) {
      setAuthToken(res.data.data.token);
    }
    setUser(createdUser);
    return createdUser;
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } finally {
      clearAuthToken();
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

export function getDefaultRouteForRole(role) {
  if (role === 'admin') return '/admin';
  if (role === 'organizer') return '/organizer';
  return '/student';
}
