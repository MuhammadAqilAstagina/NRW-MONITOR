import { useState, useEffect, useCallback } from "react";
import api from "../api/axios";

export function useZones() {
  const [zones, setZones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadZones = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get("/zones");
      setZones(res.data);
      setError(null);
    } catch (err) {
      setError(err.message);
      console.error("Failed to load zones:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadZones();
  }, [loadZones]);

  return { zones, setZones, loading, error, refetch: loadZones };
}
