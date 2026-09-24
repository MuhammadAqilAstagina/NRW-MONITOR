import { useState, useEffect, useCallback } from "react";
import api from "../api/axios";

export function useMeterTypes() {
  const [meterTypes, setMeterTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchMeterTypes = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/meter-types");
      setMeterTypes(Array.isArray(res.data) ? res.data : []);
      setError(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMeterTypes();
  }, [fetchMeterTypes]);

  const createMeterType = useCallback(
    async (data) => {
      const res = await api.post("/meter-types", data);
      await fetchMeterTypes();
      return res.data;
    },
    [fetchMeterTypes]
  );

  const updateMeterType = useCallback(
    async (id, data) => {
      const res = await api.put(`/meter-types/${id}`, data);
      await fetchMeterTypes();
      return res.data;
    },
    [fetchMeterTypes]
  );

  const deleteMeterType = useCallback(
    async (id) => {
      const res = await api.delete(`/meter-types/${id}`);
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
