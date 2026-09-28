import { useState, useEffect, useCallback } from "react";
import api from "../api/axios";
import type { AuthUser } from "../context/AuthContext";

export interface AdminResetResult {
  success: boolean;
  message: string;
  sessionId?: string;
}

export function useUsers() {
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<AuthUser[]>("/auth/users")
      .then((res) => {
        setUsers(Array.isArray(res.data) ? res.data : []);
        setError(null);
      })
      .catch((e: unknown) => {
        setError(e instanceof Error ? e.message : String(e));
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const fetchUsers = useCallback(async () => {
    try {
      const res = await api.get<AuthUser[]>("/auth/users");
      setUsers(Array.isArray(res.data) ? res.data : []);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  const resetUserPassword = useCallback(
    async (userId: number, newPassword: string, forceChange: boolean) => {
      const res = await api.post<AdminResetResult>("/auth/admin/reset-password", {
        userId,
        newPassword,
        forceChange,
      });
      await fetchUsers();
      return res.data;
    },
    [fetchUsers]
  );

  return {
    users,
    loading,
    error,
    resetUserPassword,
    refetch: fetchUsers,
  };
}
