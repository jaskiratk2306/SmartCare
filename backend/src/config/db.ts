import mongoose from "mongoose";
import { config } from "./env";
import path from "path";
import fs from "fs";
import { spawn, ChildProcess } from "child_process";

let localMongodProcess: ChildProcess | null = null;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const connectDB = async (): Promise<typeof mongoose> => {
  mongoose.set("strictQuery", false);

  // 1. Try connecting directly to configured URI
  try {
    console.log(`[Database] Attempting connection to MongoDB at: ${config.mongoUri}`);
    await mongoose.connect(config.mongoUri, {
      serverSelectionTimeoutMS: 2000,
    });
    console.log(`[Database] Connected successfully to MongoDB: ${mongoose.connection.name}`);
    return mongoose;
  } catch (initialErr: any) {
    console.warn(`[Database] Standalone MongoDB not responding (${initialErr.message}).`);
  }

  // 2. Check if host mongod.exe exists and auto-spawn local instance
  const mongodPath = "C:\\Program Files\\MongoDB\\Server\\8.2\\bin\\mongod.exe";
  const dbDir = path.resolve(__dirname, "../../data/db");

  if (fs.existsSync(mongodPath)) {
    try {
      if (!fs.existsSync(dbDir)) {
        fs.mkdirSync(dbDir, { recursive: true });
      }

      console.log(`[Database] Launching local MongoDB server using: ${mongodPath}`);
      localMongodProcess = spawn(
        mongodPath,
        ["--dbpath", dbDir, "--port", "27017", "--bind_ip", "127.0.0.1"],
        {
          detached: false,
          stdio: "ignore",
        }
      );

      localMongodProcess.on("error", (err) => {
        console.warn("[Database] Local mongod process error:", err.message);
      });

      // Allow mongod a brief moment to initialize
      await sleep(1500);

      await mongoose.connect(config.mongoUri, {
        serverSelectionTimeoutMS: 5000,
      });
      console.log(`[Database] Connected successfully to auto-launched local MongoDB: ${mongoose.connection.name}`);
      return mongoose;
    } catch (spawnErr: any) {
      console.warn(`[Database] Could not connect to auto-launched MongoDB: ${spawnErr.message}`);
    }
  }

  // 3. Fallback attempt
  console.log(`[Database] Retrying connection to ${config.mongoUri}...`);
  await mongoose.connect(config.mongoUri, {
    serverSelectionTimeoutMS: 3000,
  });
  console.log(`[Database] Connected successfully to MongoDB.`);
  return mongoose;
};

export const disconnectDB = async (): Promise<void> => {
  try {
    await mongoose.disconnect();
    if (localMongodProcess) {
      localMongodProcess.kill();
      localMongodProcess = null;
    }
    console.log("[Database] Disconnected from MongoDB.");
  } catch (error: any) {
    console.error("[Database] Error disconnecting:", error.message);
  }
};
