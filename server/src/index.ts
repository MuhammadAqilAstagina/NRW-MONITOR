import http from "node:http";
import { Server } from "socket.io";
import app from "./app.ts";
import { setupSocket } from "./sockets/socketHandler.ts";
import { user as userRepository } from "./repositories/index.ts";
import { getRedisClient, disconnectRedis } from "./lib/redis.ts";
import { startSimulator, setSocketIO } from "./simulator/status-simulator.ts";
import { rateLimit } from "express-rate-limit";
import { startTelemetryPoller } from "./telemetry/telemetry-poller.ts";
import dotenv from "dotenv";
import { validateEnvironment } from "./config/env.ts";

dotenv.config();

try {
  validateEnvironment(process.env);
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}

const PORT = Number(process.env.PORT);
const HOST = "0.0.0.0";
const CLIENT_URL = process.env.CLIENT_URL;

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: CLIENT_URL,
    methods: ["GET", "POST", "PUT", "DELETE"],
  },
});

setupSocket(io);
app.set("io", io);


app.set("trust proxy", 1);

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
});
app.use(limiter);

(async () => {
  try {
    await getRedisClient();
    console.log("✅ Redis initialized");
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("⚠️ Redis initialization failed:", message);
  }
})();

server.listen(PORT, HOST, () => {
  console.log(`Server running on http://${HOST}:${PORT}`);
  console.log(`Bisa diakses di jaringan lokal lewat IP komputer Anda pada port ${PORT}`);
  userRepository.deleteExpiredSessions().catch(() => {});
  setInterval(() => userRepository.deleteExpiredSessions().catch(() => {}), 24 * 60 * 60 * 1000);

  if (process.env.SIMULATOR_ENABLED === "true") {
    setSocketIO(io);
    startSimulator(15000);
  }
  if (process.env.TELEMETRY_ENABLED === "true") {
    if (process.env.SIMULATOR_ENABLED === "true") {
      console.error("[Telemetry] TELEMETRY_ENABLED and SIMULATOR_ENABLED cannot both be true");
    } else {
      startTelemetryPoller(
        io,
        process.env.TELEMETRY_SOURCE_URL || "http://192.168.120.7/a/api-zona1.php",
        Number(process.env.TELEMETRY_INTERVAL_MS || 5000),
        Number(process.env.TELEMETRY_TIMEOUT_MS || 4000)
      );
    }
  }
});

process.on("SIGINT", async () => {
  console.log("Shutting down...");
  await disconnectRedis();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  console.log("Shutting down...");
  await disconnectRedis();
  process.exit(0);
});

export { server, io };
