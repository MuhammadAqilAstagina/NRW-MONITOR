import { useState, useEffect, useCallback } from "react";
import api from "../api/axios";

export interface NodeTypeRef {
  id: number;
  code: string;
  name: string;
  color: string;
  category?: string | null;
  description?: string | null;
  icon: string;
}

export interface MeterTypeRef {
  id: number;
  code: string;
  name: string;
  icon: string;
  category?: string | null;
  description?: string | null;
}

export interface ZoneRef {
  id: number;
  code: string;
  name: string;
  description?: string | null;
  targetNRW: number;
}

export interface NodeData {
  id: number;
  nodeId: string;
  name: string;
  typeId: number;
  type: NodeTypeRef;
  meterTypeId: number | null;
  meterType: MeterTypeRef | null;
  meterTypeValue: number | null;
  zoneId: number | null;
  zone: ZoneRef | null;
  location: string | null;
  description: string | null;
  sr: number | null;
  maxFlowMeter: number | null;
  scadaCode: string | null;
  isActive: boolean;
  posX: number | null;
  posY: number | null;
  currentFlowRate: number;
  currentPressure: number;
  status: string;
  isLocked: boolean;
  lastDataAt: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export function useNodes(zoneId?: number | string | null, refreshKey?: number) {
  const [nodes, setNodes] = useState<NodeData[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchNodes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const url = zoneId ? `/nodes?zoneId=${zoneId}` : "/nodes";
      const res = await api.get<NodeData[]>(url);
      setNodes(res.data || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [zoneId]);

  useEffect(() => {
    fetchNodes();
  }, [fetchNodes, refreshKey]);

  return { nodes, loading, error, refetch: fetchNodes };
}
