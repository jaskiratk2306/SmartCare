"use client";
import { io, Socket } from "socket.io-client";
import {
  QueueUpdatePayload,
  TokenStageChangedPayload,
  CongestionAlertPayload,
} from "@smartfarmer/contracts";

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL ?? "http://localhost:4000";

export type SocketEventMap = {
  "queue:update": QueueUpdatePayload;
  "token:stage_changed": TokenStageChangedPayload;
  "alert:congestion": CongestionAlertPayload;
};

export interface ServerToClientEvents {
  "queue:update": (payload: QueueUpdatePayload) => void;
  "token:stage_changed": (payload: TokenStageChangedPayload) => void;
  "alert:congestion": (payload: CongestionAlertPayload) => void;
}

export interface ClientToServerEvents {
  "join:centre": (payload: { centreId: string }) => void;
}

export type TypedSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

let socket: TypedSocket | null = null;

export function getSocket(): TypedSocket {
  if (!socket) {
    socket = io(SOCKET_URL, {
      autoConnect: false,
      transports: ["websocket", "polling"],
    });
  }
  return socket;
}

export function connectSocket(): TypedSocket {
  const s = getSocket();
  if (!s.connected) s.connect();
  return s;
}

export function disconnectSocket(): void {
  socket?.disconnect();
}

export function joinCentre(centreId: string): void {
  getSocket().emit("join:centre", { centreId });
}
