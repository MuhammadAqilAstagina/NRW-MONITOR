import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import { io, type Socket } from "socket.io-client";
import type { NodeSensorData } from "../hooks/useNodes";

export interface StatusUpdatePayload {
  nodeId: string;
  status: string;
  isLocked: boolean;
  lps: number;
  lastDataAt: string | null;
}

export interface TelemetryUpdatePayload {
  nodeId: string;
  lps: number;
  lastDataAt: string | null;
  /** snapshot sensor terbaru; tidak dikirim bila station tidak punya sensor */
  sensors?: NodeSensorData[];
}

export interface ServerToClientEvents {
  connect: () => void;
  disconnect: () => void;
  "status:update": (payload: StatusUpdatePayload) => void;
  "telemetry:update": (payload: TelemetryUpdatePayload) => void;
  "node:created": (payload: unknown) => void;
  "node:updated": (payload: unknown) => void;
  "node:deleted": (payload: unknown) => void;
  "edge:created": (payload: unknown) => void;
  "edge:updated": (payload: unknown) => void;
  "edge:deleted": (payload: unknown) => void;
  "annotation:created": (payload: unknown) => void;
  "annotation:updated": (payload: unknown) => void;
  "annotation:deleted": (payload: unknown) => void;
  "reading:updated": (payload: unknown) => void;
  "totals:update": () => void;
  "node:position": (payload: unknown) => void;
  "nodes:positions": (payload: unknown) => void;
}

export interface ClientToServerEvents {
  "join:zone": (zoneId: number | string) => void;
  "leave:zone": (zoneId: number | string) => void;
  "node:reconnect": (nodeId: string) => void;
  "nodes:reconnect": (nodeIds: string[]) => void;
}

export type AppSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

interface SocketContextValue {
  socket: AppSocket | null;
  joinZone: (zoneId: number | string) => void;
  leaveZone: (zoneId: number | string) => void;
  on: <Ev extends keyof ServerToClientEvents>(
    event: Ev,
    handler: ServerToClientEvents[Ev]
  ) => () => void;
  off: <Ev extends keyof ServerToClientEvents>(
    event: Ev,
    handler: ServerToClientEvents[Ev]
  ) => void;
}

interface ConnectionValue {
  connected: boolean;
}

const SocketContext = createContext<SocketContextValue | null>(null);
const SocketConnectionContext = createContext<ConnectionValue | null>(null);

declare global {
  interface Window {
    __socket: AppSocket | null;
  }
}

export const SocketProvider = ({ children }: { children: ReactNode }) => {
  const [socket, setSocket] = useState<AppSocket | null>(null);
  const [connected, setConnected] = useState(false);
  const joinedZonesRef = useRef(new Set<number | string>());

  useEffect(() => {
    const newSocket: AppSocket = io(window.__NRW_CONFIG__?.socketUrl || window.location.origin, {
      transports: ["websocket", "polling"],
      autoConnect: true,
    });

    newSocket.on("connect", () => {
      setConnected(true);
      // Room zone di server hilang saat disconnect — wajib re-join tiap (re)connect,
      // kalau tidak semua event zone (status:update, totals:update, dll) hilang
      joinedZonesRef.current.forEach((zoneId) => {
        newSocket.emit("join:zone", zoneId);
      });
    });
    newSocket.on("disconnect", () => {
      setConnected(false);
    });

    setSocket(newSocket);
    window.__socket = newSocket;

    return () => {
      newSocket.close();
      window.__socket = null;
    };
  }, []);

  const joinZone = useCallback(
    (zoneId: number | string) => {
      joinedZonesRef.current.add(zoneId);
      socket?.emit("join:zone", zoneId);
    },
    [socket]
  );

  const leaveZone = useCallback(
    (zoneId: number | string) => {
      joinedZonesRef.current.delete(zoneId);
      socket?.emit("leave:zone", zoneId);
    },
    [socket]
  );

  const on = useCallback(
    <Ev extends keyof ServerToClientEvents>(event: Ev, handler: ServerToClientEvents[Ev]) => {
      // cast: conditional type socket.io tidak bisa direlasikan dengan indexed access generik
      socket?.on(event, handler as never);
      return () => socket?.off(event, handler as never);
    },
    [socket]
  );

  const off = useCallback(
    <Ev extends keyof ServerToClientEvents>(event: Ev, handler: ServerToClientEvents[Ev]) => {
      socket?.off(event, handler as never);
    },
    [socket]
  );

  const value = useMemo(
    () => ({ socket, joinZone, leaveZone, on, off }),
    [socket, joinZone, leaveZone, on, off]
  );

  const connectionValue = useMemo(() => ({ connected }), [connected]);

  return (
    <SocketContext.Provider value={value}>
      <SocketConnectionContext.Provider value={connectionValue}>
        {children}
      </SocketConnectionContext.Provider>
    </SocketContext.Provider>
  );
};

export function useSocketContext() {
  const ctx = useContext(SocketContext);
  const connCtx = useContext(SocketConnectionContext);
  if (!ctx) throw new Error("useSocketContext must be used within SocketProvider");
  return { ...ctx, connected: connCtx?.connected ?? false };
}
