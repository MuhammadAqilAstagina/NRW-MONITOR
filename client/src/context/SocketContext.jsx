import { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { io } from 'socket.io-client';

const SocketContext = createContext(null);
const SocketConnectionContext = createContext(null);

export function SocketProvider({ children }) {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const newSocket = io(window.location.origin, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
    });

    newSocket.on('connect', () => {
      setConnected(true);
    });
    newSocket.on('disconnect', () => {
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
    (zoneId) => {
      socket?.emit('join:zone', zoneId);
    },
    [socket]
  );

  const leaveZone = useCallback(
    (zoneId) => {
      socket?.emit('leave:zone', zoneId);
    },
    [socket]
  );

  const on = useCallback(
    (event, handler) => {
      socket?.on(event, handler);
      return () => socket?.off(event, handler);
    },
    [socket]
  );

  const off = useCallback(
    (event, handler) => {
      socket?.off(event, handler);
    },
    [socket]
  );

  const value = useMemo(
    () => ({ socket, joinZone, leaveZone, on, off }),
    [socket, joinZone, leaveZone, on, off]
  );

  const connectionValue = useMemo(
    () => ({ connected }),
    [connected]
  );

  return (
    <SocketContext.Provider value={value}>
      <SocketConnectionContext.Provider value={connectionValue}>
        {children}
      </SocketConnectionContext.Provider>
    </SocketContext.Provider>
  );
}

export function useSocketContext() {
  const ctx = useContext(SocketContext);
  const connCtx = useContext(SocketConnectionContext);
  if (!ctx) throw new Error('useSocketContext must be used within SocketProvider');
  return { ...ctx, connected: connCtx?.connected ?? false };
}
