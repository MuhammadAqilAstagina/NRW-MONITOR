import { useState, useEffect, useCallback } from "react";
import api from "../api/axios";

export function useNodes(zoneId) {
  const [nodes, setNodes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchNodes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const url = zoneId ? `/nodes?zoneId=${zoneId}` : "/nodes";
      const res = await api.get(url);
      setNodes(res.data || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [zoneId]);

  useEffect(() => {
    fetchNodes();
  }, [fetchNodes]);

  return { nodes, loading, error, refetch: fetchNodes };
}
