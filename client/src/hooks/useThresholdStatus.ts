import { useState, useEffect, useCallback } from "react";
import api from "../api/axios";

export interface ThresholdStatus {
  targetNRW?: number | null;
  nodesWithAlerts?: number;
  totalNodes?: number;
}

export function useThresholdStatus(zoneId?: number | string | null) {
  const [status, setStatus] = useState<ThresholdStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    if (!zoneId) {
      setStatus(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<ThresholdStatus>(
        `/nrw-calculations/thresholds/status?zoneId=${zoneId}`
      );
      setStatus(res.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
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
