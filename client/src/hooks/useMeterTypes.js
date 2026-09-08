import { useState, useEffect, useCallback } from 'react';
import api from '../api/axios';

export function useMeterTypes() {
  const [meterTypes, setMeterTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadMeterTypes = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/meter-types');
      setMeterTypes(res.data);
      setError(null);
    } catch (err) {
      setError(err.message);
      console.error('Failed to load meter types:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMeterTypes();
  }, [loadMeterTypes]);

  return { meterTypes, loading, error, refetch: loadMeterTypes };
}