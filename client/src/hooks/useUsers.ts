import { useState, useEffect, useCallback } from "react";
import api from "../api/axios";
import type { AuthUser } from "../context/AuthContext";

export interface CreateUserPayload {
  username: string;
  name: string;
  password: string;
  forceChange: boolean;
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

  const createUser = useCallback(async (payload: CreateUserPayload) => {
      const res = await api.post<AuthUser>("/auth/users", payload);
      await fetchUsers();
      return res.data;
    }, [fetchUsers]);

  return {
    users,
    loading,
    error,
    createUser,
    refetch: fetchUsers,
  };
}
