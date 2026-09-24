import { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import api from "../api/axios";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const isAuthenticated = !!user;

  const hasRole = useCallback(
    (...requiredRoles) => {
      if (!user) return false;
      const hierarchy = { ADMIN: 3 };
      return requiredRoles.some((role) => hierarchy[user.role] >= hierarchy[role]);
    },
    [user]
  );

  const login = useCallback(async (username, password) => {
    const res = await api.post("/auth/login", { username, password });
    const { user: userData, forcePasswordChange } = res.data;
    setUser(userData);
    return { user: userData, forcePasswordChange };
  }, []);

  const changePassword = useCallback(async (currentPassword, newPassword) => {
    const res = await api.post("/auth/change-password", {
      oldPassword: currentPassword,
      newPassword,
    });
    const { user: userData } = res.data;
    setUser(userData);
    return res.data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch (e) {
      // Ignore
    }
    setUser(null);
  }, []);

  const me = useCallback(async () => {
    const res = await api.get("/auth/me");
    setUser(res.data);
    return res.data;
  }, []);

  useEffect(() => {
    const initAuth = async () => {
      try {
        await me();
      } catch (e) {
        // Not authenticated
      } finally {
        setLoading(false);
      }
    };
    initAuth();
  }, [me]);

  const ctxValue = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated,
      login,
      logout,
      hasRole,
      changePassword,
      me,
    }),
    [user, loading, isAuthenticated, login, logout, hasRole, changePassword, me]
  );

  return <AuthContext.Provider value={ctxValue}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
