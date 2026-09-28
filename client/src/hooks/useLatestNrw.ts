import { useNrwHistory } from "./useNrwCalculation";

export function useLatestNrw(zoneId?: number | string | null) {
  const { data, loading, refetch } = useNrwHistory(zoneId);
  const nrw = data?.[0] || null;

  return { nrw, loading, refetch };
}
