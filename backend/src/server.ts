import { createApp } from "./app";
import { connectDB, disconnectDB } from "./config/db";
import { config } from "./config/env";

const startServer = async () => {
  try {
    // Connect to MongoDB
    await connectDB();

    const app = createApp();

    const server = app.listen(config.port, () => {
      console.log(`====================================================`);
      console.log(`🌾 SmartCare Backend Server running in [${config.nodeEnv}] mode`);
      console.log(`🚀 Listening on http://localhost:${config.port}`);
      console.log(`📡 Health Check: http://localhost:${config.port}/health`);
      console.log(`📖 API Documentation: http://localhost:${config.port}/api/auth`);
      console.log(`====================================================`);
    });

    // Graceful shutdown handling
    const gracefulShutdown = async (signal: string) => {
      console.log(`\n[Server] Received ${signal}. Shutting down gracefully...`);
      server.close(async () => {
        await disconnectDB();
        console.log("[Server] Closed HTTP server & database connections. Exiting process.");
        process.exit(0);
      });
    };

    process.on("SIGINT", () => gracefulShutdown("SIGINT"));
    process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
  } catch (error: any) {
    console.error("[Server] Fatal error during server initialization:", error);
    process.exit(1);
  }
};

if (require.main === module) {
  startServer();
}

export { startServer };
