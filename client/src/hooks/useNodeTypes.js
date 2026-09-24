import { useState, useEffect, useCallback } from "react";
import api from "../api/axios";

export function useNodeTypes() {
  const [nodeTypes, setNodeTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchNodeTypes = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/node-types");
      setNodeTypes(Array.isArray(res.data) ? res.data : []);
      setError(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNodeTypes();
  }, [fetchNodeTypes]);

  const createNodeType = useCallback(
    async (data) => {
      const res = await api.post("/node-types", data);
      await fetchNodeTypes();
      return res.data;
    },
    [fetchNodeTypes]
  );

  const updateNodeType = useCallback(
    async (id, data) => {
      const res = await api.put(`/node-types/${id}`, data);
      await fetchNodeTypes();
      return res.data;
    },
    [fetchNodeTypes]
  );

  const deleteNodeType = useCallback(
    async (id) => {
      const res = await api.delete(`/node-types/${id}`);
      await fetchNodeTypes();
      return res.data;
    },
    [fetchNodeTypes]
  );

  return {
    nodeTypes,
    loading,
    error,
    createNodeType,
    updateNodeType,
    deleteNodeType,
    refetch: fetchNodeTypes,
  };
}
