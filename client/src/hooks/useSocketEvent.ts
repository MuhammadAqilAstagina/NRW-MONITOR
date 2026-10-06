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
    const listener = ((...args: unknown[]) => {
      (handlerRef.current as (...a: unknown[]) => void)(...args);
    }) as ServerToClientEvents[Ev];
    const unsubscribe = on(event, listener);
    return unsubscribe;
  }, [event, on]);
}

export function useSocketEvents<Ev extends keyof ServerToClientEvents>(
  events: readonly Ev[],
  handler: ServerToClientEvents[Ev]
) {
  const { on } = useSocketContext();
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    const listeners = events.map((event) => {
      const listener = ((...args: unknown[]) => {
        (handlerRef.current as (...a: unknown[]) => void)(...args);
      }) as ServerToClientEvents[Ev];
      const unsubscribe = on(event, listener);
      return { event, unsubscribe };
    });
    return () => {
      listeners.forEach(({ unsubscribe }) => unsubscribe());
    };
  }, [events, on]);
}
