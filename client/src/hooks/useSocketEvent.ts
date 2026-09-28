import { useEffect, useRef } from "react";
import { useSocketContext, type ServerToClientEvents } from "../context/SocketContext";

export function useSocketEvent<Ev extends keyof ServerToClientEvents>(
  event: Ev,
  handler: ServerToClientEvents[Ev]
) {
  const { on } = useSocketContext();
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    // wrapper stabil: handler terbaru diambil dari ref saat event tiba
    const listener = ((...args: unknown[]) => {
      (handlerRef.current as (...a: unknown[]) => void)(...args);
    }) as ServerToClientEvents[Ev];
    const unsubscribe = on(event, listener);
    return unsubscribe;
  }, [event, on]);
}
