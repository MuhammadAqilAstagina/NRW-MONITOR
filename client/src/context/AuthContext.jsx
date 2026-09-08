import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [accessToken, setAccessToken] = useState(() => sessionStorage.getItem('accessToken'));
  const [loading, setLoading] = useState(true);

  const isAuthenticated = !!user;

  const hasRole = useCallback((...requiredRoles) => {
    if (!user) return false;
    const hierarchy = { ADMIN: 3 };
    return requiredRoles.some(role => hierarchy[user.role] >= hierarchy[role]);
  }, [user]);

  const login = useCallback(async (username, password) => {
    const res = await api.post('/auth/login', { username, password });
    const { user: userData, accessToken: token, forcePasswordChange } = res.data;
    setUser(userData);
    setAccessToken(token);
    sessionStorage.setItem('accessToken', token);
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    return { user: userData, forcePasswordChange };
  }, []);

  const changePassword = useCallback(async (currentPassword, newPassword) => {
    const res = await api.post('/auth/change-password', { oldPassword: currentPassword, newPassword });
    const { user: userData, accessToken: token } = res.data;
    setUser(userData);
    setAccessToken(token);
    sessionStorage.setItem('accessToken', token);
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    return res.data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch (e) {
      // Ignore
    }
    setUser(null);
    setAccessToken(null);
    sessionStorage.removeItem('accessToken');
    delete api.defaults.headers.common['Authorization'];
  }, []);

  const refresh = useCallback(async () => {
    try {
      const res = await api.post('/auth/refresh');
      const { accessToken: token } = res.data;
      setAccessToken(token);
      sessionStorage.setItem('accessToken', token);
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      return token;
    } catch (e) {
      await logout();
      throw e;
    }
  }, [logout]);

  const me = useCallback(async () => {
    const res = await api.get('/auth/me');
    setUser(res.data);
    return res.data;
  }, []);

  useEffect(() => {
    const initAuth = async () => {
      const savedToken = sessionStorage.getItem('accessToken');
      if (savedToken) {
        api.defaults.headers.common['Authorization'] = `Bearer ${savedToken}`;
        setAccessToken(savedToken);
        try {
          await me();
          setLoading(false);
          return;
        } catch (e) {
          // Token invalid/expired — try refresh
        }
      }

      try {
        await refresh();
        await me();
      } catch (e) {
        // Not authenticated
      } finally {
        setLoading(false);
      }
    };
    initAuth();
  }, [me, refresh]);

  return (
    <AuthContext.Provider value={{ user, accessToken, loading, isAuthenticated, login, logout, refresh, hasRole, changePassword, me }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
