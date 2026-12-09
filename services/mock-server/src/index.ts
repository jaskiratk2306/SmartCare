import express from "express";
import http from "http";
import { Server as SocketIOServer } from "socket.io";
import cors from "cors";
import { v4 as uuidv4 } from "uuid";

import authRouter from "./routes/auth";
import centresRouter from "./routes/centres";
import tokensRouter from "./routes/tokens";
import queueRouter from "./routes/queue";
import auditLogsRouter from "./routes/auditLogs";
import analyticsRouter from "./routes/analytics";
import predictRouter from "./routes/predict";

import { store, getCentreQueue, addAuditLog, updateToken } from "./store";
import { setStageChangeEmitter, emitStageChange } from "./events";
import {
  TokenStageChangedPayload,
  QueueUpdatePayload,
  CongestionAlertPayload,
  Token,
  TokenStage,
} from "@smartfarmer/contracts";

const app = express();
const httpServer = http.createServer(app);

const io = new SocketIOServer(httpServer, {
  cors: { origin: "*", methods: ["GET", "POST", "PATCH"] },
});

app.use(cors());
app.use(express.json());

// Routes
app.use("/auth", authRouter);
app.use("/centres", centresRouter);
app.use("/tokens", tokensRouter);
app.use("/queue", queueRouter);
app.use("/audit-logs", auditLogsRouter);
app.use("/analytics", analyticsRouter);
app.use("/predict", predictRouter);

// Forward all /api routes to the backend service (port 5000)
app.use("/api", async (req, res) => {
  const targetUrl = `http://127.0.0.1:5000/api${req.url}`;
  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (req.headers.authorization) headers["Authorization"] = req.headers.authorization as string;
    if (req.headers["x-username"]) headers["x-username"] = req.headers["x-username"] as string;

    const response = await fetch(targetUrl, {
      method: req.method,
      headers,
      body: ["GET", "HEAD"].includes(req.method) ? undefined : JSON.stringify(req.body),
    });

    const text = await response.text();
    try {
      const data = JSON.parse(text);
      return res.status(response.status).json(data);
    } catch {
      return res.status(response.status).json({
        success: false,
        message: text || `Upstream backend returned HTTP ${response.status}`,
      });
    }
  } catch (err: any) {
    return res.status(503).json({
      success: false,
      message: `Backend service (port 5000) is unreachable. Run 'pnpm dev' to start all services.`,
      error: err.message,
    });
  }
});

app.get("/health", (_req, res) => {
  res.json({ success: true, data: { status: "ok", uptime: process.uptime() } });
});

// Socket.io
io.on("connection", (socket) => {
  console.log(`[socket] client connected: ${socket.id}`);

  socket.on("join:centre", ({ centreId }: { centreId: string }) => {
    socket.join(`centre:${centreId}`);
    console.log(`[socket] ${socket.id} joined centre:${centreId}`);
    const payload: QueueUpdatePayload = {
      centreId,
      queue: getCentreQueue(centreId),
    };
    socket.emit("queue:update", payload);
  });

  socket.on("disconnect", () => {
    console.log(`[socket] client disconnected: ${socket.id}`);
  });
});

setStageChangeEmitter((token: Token, previousStage: TokenStage) => {
  const stagePayload: TokenStageChangedPayload = {
    centreId: token.centreId,
    token,
    previousStage,
  };
  io.to(`centre:${token.centreId}`).emit("token:stage_changed", stagePayload);

  const queuePayload: QueueUpdatePayload = {
    centreId: token.centreId,
    queue: getCentreQueue(token.centreId),
  };
  io.to(`centre:${token.centreId}`).emit("queue:update", queuePayload);

  const centre = store.centres.find((c) => c.id === token.centreId);
  if (centre) {
    const loadPercent = Math.round((centre.currentLoad / centre.capacity) * 100);
    if (loadPercent >= 85) {
      const alert: CongestionAlertPayload = {
        centreId: centre.id,
        centreName: centre.name,
        loadPercent,
        message: `${centre.name} is at ${loadPercent}% capacity. Consider diverting new arrivals.`,
      };
      io.emit("alert:congestion", alert);
    }
  }
});

// Auto-advance one active token every 8 seconds
const STAGE_ORDER: TokenStage[] = ["queued", "gate_in", "weighment", "quality_assay", "accepted"];

setInterval(() => {
  const active = store.tokens.filter((t) => !["accepted", "rejected"].includes(t.stage));
  if (active.length === 0) return;

  const token = active[Math.floor(Math.random() * active.length)];
  const currentIdx = STAGE_ORDER.indexOf(token.stage);
  if (currentIdx === -1 || currentIdx >= STAGE_ORDER.length - 1) return;

  const previousStage = token.stage;
  const nextStage = STAGE_ORDER[currentIdx + 1];

  const patch: Partial<Token> = { stage: nextStage };
  if (nextStage === "weighment") {
    patch.weight = 100 + Math.floor(Math.random() * 400);
  }
  if (nextStage === "quality_assay" || nextStage === "accepted") {
    patch.qualityGrade = (["A", "B", "C"] as const)[Math.floor(Math.random() * 3)];
  }

  const updated = updateToken(token.id, patch);
  if (!updated) return;

  addAuditLog({
    id: uuidv4(),
    tokenId: updated.id,
    tokenNumber: updated.tokenNumber,
    centreId: updated.centreId,
    action: `stage_changed:${previousStage}->${nextStage}`,
    performedBy: "system-auto",
    details: { previousStage, newStage: nextStage, auto: true },
    timestamp: new Date().toISOString(),
  });

  emitStageChange(updated, previousStage);
  console.log(`[auto] Token ${updated.tokenNumber}: ${previousStage} -> ${nextStage}`);
}, 8000);

const PORT = process.env.PORT ?? 4000;
httpServer.listen(PORT, () => {
  console.log(`PS-26032 Mock Server running at http://localhost:${PORT}`);
  console.log(`Seeded: ${store.centres.length} centres, ${store.tokens.length} tokens`);
});
