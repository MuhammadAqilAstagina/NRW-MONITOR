import { useState, useEffect, useCallback } from "react";
import api from "../api/axios";

export interface NodeType {
  id: number;
  code: string;
  name: string;
  color: string;
  category: string | null;
  description: string | null;
  icon: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface NodeTypeInput {
  code: string;
  name: string;
  color?: string;
  category?: string | null;
  description?: string | null;
  icon?: string;
}

export function useNodeTypes() {
  const [nodeTypes, setNodeTypes] = useState<NodeType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchNodeTypes = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<NodeType[]>("/node-types");
      setNodeTypes(Array.isArray(res.data) ? res.data : []);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNodeTypes();
  }, [fetchNodeTypes]);

  const createNodeType = useCallback(
    async (data: NodeTypeInput) => {
      const res = await api.post<NodeType>("/node-types", data);
      await fetchNodeTypes();
      return res.data;
    },
    [fetchNodeTypes]
  );

  const updateNodeType = useCallback(
    async (id: number, data: NodeTypeInput) => {
      const res = await api.put<NodeType>(`/node-types/${id}`, data);
      await fetchNodeTypes();
      return res.data;
    },
    [fetchNodeTypes]
  );

  const deleteNodeType = useCallback(
    async (id: number) => {
      const res = await api.delete<unknown>(`/node-types/${id}`);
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
