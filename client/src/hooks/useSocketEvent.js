import { useEffect, useRef } from 'react';
import { useSocketContext } from '../context/SocketContext';

export function useSocketEvent(event, handler) {
  const { on } = useSocketContext();
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    const unsubscribe = on(event, (...args) => handlerRef.current(...args));
    return unsubscribe;
  }, [event, on]);
}

export function useSocket() {
  return useSocketContext();
}
