import { useState, useEffect, useCallback } from "react";
import api from "../api/axios";

export function useNrwHistory(zoneId) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = zoneId ? `?zoneId=${zoneId}` : "";
      const res = await api.get(`/nrw-calculations/history${params}`);
      setData(res.data || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [zoneId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
}

export function useComputeNrw() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const compute = useCallback(async (zoneId, periodStart, periodEnd) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.post("/nrw-calculations/compute", { zoneId, periodStart, periodEnd });
      return res.data;
    } catch (e) {
      setError(e.message);
      throw e;
    } finally {
      setLoading(false);
    }
  }, []);

  return { compute, loading, error };
}
