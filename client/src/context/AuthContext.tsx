import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  type ReactNode,
} from "react";
import api from "../api/axios";

export interface AuthUser {
  id: number;
  username: string;
  name: string;
  role: string;
  isActive?: boolean;
  isFirstLogin?: boolean;
  lastLoginAt?: string | null;
}

interface LoginResult {
  user: AuthUser;
  forcePasswordChange: boolean;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<LoginResult>;
  logout: () => Promise<void>;
  hasRole: (...requiredRoles: string[]) => boolean;
  changePassword: (currentPassword: string, newPassword: string) => Promise<unknown>;
  updateProfile: (username: string, currentPassword: string, newPassword?: string) => Promise<AuthUser>;
  me: () => Promise<AuthUser>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const isAuthenticated = !!user;

  const hasRole = useCallback(
    (...requiredRoles: string[]) => {
      if (!user) return false;
      const hierarchy: Record<string, number> = { ADMIN: 3, OPERATOR: 2 };
      return requiredRoles.some((role) => hierarchy[user.role] >= hierarchy[role]);
    },
    [user]
  );

  const login = useCallback(async (username: string, password: string) => {
    const res = await api.post<{ user: AuthUser; forcePasswordChange: boolean }>("/auth/login", {
      username,
      password,
    });
    const { user: userData, forcePasswordChange } = res.data;
    setUser(userData);
    return { user: userData, forcePasswordChange };
  }, []);

  const changePassword = useCallback(async (currentPassword: string, newPassword: string) => {
    const res = await api.post<{ user: AuthUser }>("/auth/change-password", {
      oldPassword: currentPassword,
      newPassword,
    });
    const { user: userData } = res.data;
    setUser(userData);
    return res.data;
  }, []);

  const updateProfile = useCallback(async (username: string, currentPassword: string, newPassword?: string) => {
    const res = await api.patch<AuthUser>("/auth/me", { username, currentPassword, newPassword });
    setUser(res.data);
    return res.data;
  }, [changePassword]);

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // Ignore
    }
    setUser(null);
  }, []);

  const me = useCallback(async () => {
    const res = await api.get<AuthUser>("/auth/me");
    setUser(res.data);
    return res.data;
  }, []);

  useEffect(() => {
    const initAuth = async () => {
      try {
        await me();
      } catch {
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
      updateProfile,
      me,
    }),
    [user, loading, isAuthenticated, login, logout, hasRole, changePassword, updateProfile, me]
  );

  return <AuthContext.Provider value={ctxValue}>{children}</AuthContext.Provider>;
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
