"use client";
import { useEffect, useCallback } from "react";
import { connectSocket, getSocket, joinCentre, ServerToClientEvents } from "@/lib/socket";

export function useSocket(centreId: string | undefined) {
  useEffect(() => {
    if (!centreId) return;
    connectSocket();
    joinCentre(centreId);
  }, [centreId]);

  const subscribe = useCallback(
    <K extends keyof ServerToClientEvents>(event: K, handler: ServerToClientEvents[K]) => {
      const socket = getSocket() as unknown as {
        on: (ev: string, fn: (...args: never[]) => void) => void;
        off: (ev: string, fn: (...args: never[]) => void) => void;
      };
      const fn = handler as unknown as (...args: never[]) => void;
      socket.on(event, fn);
      return () => {
        socket.off(event, fn);
      };
    },
    []
  );

  return { subscribe };
}
