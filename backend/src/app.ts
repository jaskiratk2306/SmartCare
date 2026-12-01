import express, { Application, Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { config } from "./config/env";
import { errorHandler } from "./middleware/errorHandler";
import { apiLimiter } from "./middleware/rateLimiter";

// Route imports
import authRoutes from "./routes/authRoutes";
import farmerRoutes from "./routes/farmerRoutes";
import centreRoutes from "./routes/centreRoutes";
import slotRoutes from "./routes/slotRoutes";
import bookingRoutes from "./routes/bookingRoutes";
import queueRoutes from "./routes/queueRoutes";
import procurementRoutes from "./routes/procurementRoutes";
import paymentRoutes from "./routes/paymentRoutes";
import integrationRoutes from "./routes/integrationRoutes";
import notificationRoutes from "./routes/notificationRoutes";
import { login } from "./controllers/authController";

export const createApp = (): Application => {
  const app: Application = express();

  // Security Middlewares
  app.use(helmet());
  app.use(
    cors({
      origin: "*",
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization", "x-username"],
    })
  );

  // Request Logging
  if (config.nodeEnv !== "test") {
    app.use(morgan("dev"));
  }

  // Body Parsing
  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ extended: true, limit: "10mb" }));

  // Apply general rate limiting
  app.use(apiLimiter);

  // Health check endpoint
  app.get("/health", (_req: Request, res: Response) => {
    res.status(200).json({
      success: true,
      message: "SmartCare Backend API is healthy",
      data: {
        environment: config.nodeEnv,
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
      },
    });
  });

  // Direct compatibility route for existing frontend login at /auth/login
  app.post("/auth/login", login);

  // Core API Routes
  app.use("/api/auth", authRoutes);
  app.use("/api/farmers", farmerRoutes);
  app.use("/api/centres", centreRoutes);
  app.use("/api/slots", slotRoutes);
  app.use("/api/bookings", bookingRoutes);
  app.use("/api/queue", queueRoutes);
  app.use("/api/procurement", procurementRoutes);
  app.use("/api/payments", paymentRoutes);
  app.use("/api/integrations", integrationRoutes);
  app.use("/api/notifications", notificationRoutes);

  // 404 Route Handler
  app.use((req: Request, res: Response) => {
    res.status(404).json({
      success: false,
      message: `Resource not found: ${req.method} ${req.originalUrl}`,
    });
  });

  // Centralized Error Handler
  app.use(errorHandler);

  return app;
};
