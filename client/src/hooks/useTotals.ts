import { useState, useEffect, useCallback, useRef } from "react";
import api from "../api/axios";

export interface TypeTotals {
  count: number;
  produksi: number;
  distribusi: number;
  billed: number;
  pemakaian: number;
}

export interface TotalsBreakdown {
  produksiMinDistribusi: number;
  distribusiMinPemakaian: number;
  produksiMinPemakaian: number;
}

export interface Totals {
  produksi: number;
  distribusi: number;
  billed: number;
  pemakaian: number;
  rasio?: number;
  breakdown?: TotalsBreakdown;
  nodeCount?: number;
  edgeCount?: number;
  perType?: Record<string, TypeTotals>;
  source?: string;
  nrw?: number;
  nrwPercent?: number;
}

export function useTotals(zoneId?: number | string | null, refreshKey?: number) {
  const [totals, setTotals] = useState<Totals>({
    produksi: 0,
    distribusi: 0,
    billed: 0,
    pemakaian: 0,
    nrw: 0,
    nrwPercent: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const loadTotals = useCallback(async () => {
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      setLoading(true);
      const url = zoneId ? `/totals?zoneId=${zoneId}` : "/totals";
      const res = await api.get<Totals>(url, { signal: controller.signal });
      if (!controller.signal.aborted) {
        setTotals(res.data);
        setError(null);
      }
    } catch (err) {
      const e = err as { name?: string; code?: string };
      if (e?.name !== "CanceledError" && e?.code !== "ERR_CANCELED") {
        setError(err instanceof Error ? err.message : String(err));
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
