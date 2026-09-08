import { useState, useEffect, useCallback } from 'react';
import api from '../api/axios';

export function useNodeTypes() {
  const [nodeTypes, setNodeTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadNodeTypes = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/node-types');
      setNodeTypes(res.data);
      setError(null);
    } catch (err) {
      setError(err.message);
      console.error('Failed to load node types:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNodeTypes();
  }, [loadNodeTypes]);

  return { nodeTypes, loading, error, refetch: loadNodeTypes };
}