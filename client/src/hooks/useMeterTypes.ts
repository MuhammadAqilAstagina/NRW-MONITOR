import { useState, useEffect, useCallback } from "react";
import api from "../api/axios";

export interface MeterType {
  id: number;
  code: string;
  name: string;
  icon: string;
  category: string | null;
  description: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface MeterTypeInput {
  code: string;
  name: string;
  icon?: string;
  category?: string | null;
  description?: string | null;
}

export function useMeterTypes() {
  const [meterTypes, setMeterTypes] = useState<MeterType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMeterTypes = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<MeterType[]>("/meter-types");
      setMeterTypes(Array.isArray(res.data) ? res.data : []);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMeterTypes();
  }, [fetchMeterTypes]);

  const createMeterType = useCallback(
    async (data: MeterTypeInput) => {
      const res = await api.post<MeterType>("/meter-types", data);
      await fetchMeterTypes();
      return res.data;
    },
    [fetchMeterTypes]
  );

  const updateMeterType = useCallback(
    async (id: number, data: MeterTypeInput) => {
      const res = await api.put<MeterType>(`/meter-types/${id}`, data);
      await fetchMeterTypes();
      return res.data;
    },
    [fetchMeterTypes]
  );

  const deleteMeterType = useCallback(
    async (id: number) => {
      const res = await api.delete<unknown>(`/meter-types/${id}`);
      await fetchMeterTypes();
      return res.data;
    },
    [fetchMeterTypes]
  );

  return {
    meterTypes,
    loading,
    error,
    createMeterType,
    updateMeterType,
    deleteMeterType,
    refetch: fetchMeterTypes,
  };
}
