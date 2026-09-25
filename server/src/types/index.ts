// Tipe bersama untuk seluruh server

export type Role = "ADMIN";

export interface SessionUser {
  id: number;
  username: string;
  role: string;
  name: string;
}

export interface ApiUser {
  id: number;
  username: string;
  role: string;
  name: string;
  isActive?: boolean;
  isFirstLogin?: boolean;
}

export type ActorId = number | string;

// Payload event Socket.IO (server -> client)
export interface NodeCreatedEvent {
  id: number;
  name: string;
  type: string;
  coordinates: { x: number; y: number };
}

export interface NodeTelemetryEvent {
  nodeId: number;
  currentFlowRate: number;
  timestamp: Date | string;
}

export interface StatusUpdatePayload {
  nodeId: number;
  status: "ONLINE" | "OFFLINE" | "ERROR";
  isLocked?: boolean;
  currentFlowRate?: number;
  lastDataAt?: string;
}

// Payload event Socket.IO (client -> server)
export interface TopologyUpdatedEvent {
  edges: unknown[];
  nodes: unknown[];
}
