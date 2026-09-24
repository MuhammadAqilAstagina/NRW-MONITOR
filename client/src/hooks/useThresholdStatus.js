import { useState, useEffect, useCallback } from "react";
import api from "../api/axios";

export function useThresholdStatus(zoneId) {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetch = useCallback(async () => {
    if (!zoneId) {
      setStatus(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/nrw-calculations/thresholds/status?zoneId=${zoneId}`);
      setStatus(res.data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [zoneId]);

  useEffect(() => {
    fetch();
    const interval = setInterval(fetch, 30000);
    return () => clearInterval(interval);
  }, [fetch]);

  return { status, loading, error, refetch: fetch };
}
