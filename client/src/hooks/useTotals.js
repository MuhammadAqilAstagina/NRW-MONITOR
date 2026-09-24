import { useState, useEffect, useCallback, useRef } from "react";
import api from "../api/axios";

export function useTotals(zoneId, refreshKey) {
  const [totals, setTotals] = useState({
    produksi: 0,
    distribusi: 0,
    billed: 0,
    pemakaian: 0,
    nrw: 0,
    nrwPercent: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);

  const loadTotals = useCallback(async () => {
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      setLoading(true);
      const url = zoneId ? `/totals?zoneId=${zoneId}` : "/totals";
      const res = await api.get(url, { signal: controller.signal });
      if (!controller.signal.aborted) {
        setTotals(res.data);
        setError(null);
      }
    } catch (err) {
      if (err?.name !== "CanceledError" && err?.code !== "ERR_CANCELED") {
        setError(err.message);
        console.error("Failed to load totals:", err);
      }
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, [zoneId]);

  useEffect(() => {
    loadTotals();
  }, [loadTotals, refreshKey]);

  return { totals, loading, error, refetch: loadTotals };
}
