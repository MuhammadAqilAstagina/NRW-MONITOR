import { useState, useEffect, useCallback } from "react";
import api from "../api/axios";

export interface Zone {
  id: number;
  code: string;
  name: string;
  description: string | null;
  targetNRW: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export function useZones() {
  const [zones, setZones] = useState<Zone[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadZones = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get<Zone[]>("/zones");
      setZones(res.data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      console.error("Failed to load zones:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadZones();
  }, [loadZones]);

  return { zones, setZones, loading, error, refetch: loadZones };
}
