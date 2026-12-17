import { useCallback, useState } from "react";
import api from "../api/axios";

export type ReadingPayload = { produksi?: number; distribusi?: number; billed?: number; debitAir?: number; pemakaian?: number };

export function useReadings() {
  const [loading, setLoading] = useState(false);
  const saveReading = useCallback(async (nodeId: number, payload: ReadingPayload) => {
    setLoading(true);
    try { return (await api.put(`/readings/${nodeId}`, payload)).data; }
    finally { setLoading(false); }
  }, []);
  return { saveReading, loading };
}
