import { useState, useEffect, useCallback } from 'react';
import api from '../api/axios';

export function useLatestNrw(zoneId) {
  const [nrw, setNrw] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const params = zoneId ? `?zoneId=${zoneId}` : '';
      const res = await api.get(`/nrw-calculations/history${params}`);
      const history = res.data?.data || [];
      if (history.length > 0) setNrw(history[0]);
    } catch (e) {
      // silent
    } finally {
      setLoading(false);
    }
  }, [zoneId]);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { nrw, loading, refetch: fetch };
}
