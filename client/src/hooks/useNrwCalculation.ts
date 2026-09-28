import { useState, useEffect, useCallback } from "react";
import api from "../api/axios";

export interface NrwCalculation {
  id: number;
  zoneId: number;
  periodStart: string;
  periodEnd: string;
  totalProduksi: number;
  totalDistribusi: number;
  totalBilled: number;
  totalPemakaian: number;
  totalNRW: number;
  totalNRWPercent: number;
  physicalLoss: number | null;
  commercialLoss: number | null;
  totalSR: number | null;
  pemakaianPerSR: number | null;
  rasioVsTarget: number | null;
  calculationMethod: string;
  computedAt: string;
  computedBy: string;
  notes: string | null;
}

export function useNrwHistory(zoneId?: number | string | null) {
  const [data, setData] = useState<NrwCalculation[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = zoneId ? `?zoneId=${zoneId}` : "";
      const res = await api.get<NrwCalculation[]>(`/nrw-calculations/history${params}`);
      setData(res.data || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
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
  const [error, setError] = useState<string | null>(null);

  const compute = useCallback(
    async (zoneId: number | string | null, periodStart: string, periodEnd: string) => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.post<NrwCalculation>("/nrw-calculations/compute", {
          zoneId,
          periodStart,
          periodEnd,
        });
        return res.data;
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
        throw e;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  return { compute, loading, error };
}
