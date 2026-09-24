import dotenv from "dotenv";
// Pastikan dotenv di-load sebelum meng-import modul internal
if (process.env.NODE_ENV !== "test") {
  dotenv.config();
}

import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import cookieParser from "cookie-parser";

import prisma from "./lib/prisma.js";
import { getRedisClient } from "./lib/redis.js";
import { authenticate, optionalAuth, requireRole } from "./middleware/auth.js";
import { swaggerSpec, swaggerUi } from "./config/swagger.js";

import authRouter from "./routes/auth.routes.js";
import nodesRouter from "./routes/nodes.routes.js";
import nodeTypesRouter from "./routes/nodeTypes.routes.js";
import meterTypesRouter from "./routes/meterTypes.routes.js";
import readingsRouter from "./routes/readings.routes.js";
import edgesRouter from "./routes/edges.routes.js";
import totalsRouter from "./routes/totals.routes.js";
import zonesRouter from "./routes/zones.routes.js";
import annotationsRouter from "./routes/annotations.routes.js";
import importRouter from "./routes/import.routes.js";
import nrwCalculationRouter from "./routes/nrwCalculation.routes.js";
import exportRouter from "./routes/export.routes.js";
import nodesBulkRouter from "./routes/nodesBulk.routes.js";
import validationRouter from "./routes/validation.routes.js";

const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";
const app = express();

// 1. Core & Security Middlewares
app.use(helmet());
app.use(cors({ origin: CLIENT_URL, credentials: true }));
app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());

// 2. Global Rate Limiter
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: "Terlalu banyak request, coba lagi nanti." },
});
app.use("/api", limiter);

// 3. Dedicated Auth Limiter
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: "Terlalu banyak percobaan login, coba lagi nanti." },
});

// 4. Health Check Endpoint
app.get("/api/health", async (req, res) => {
  const checks = { timestamp: new Date().toISOString() };

  try {
    await prisma.$queryRaw`SELECT 1`;
    checks.mysql = {
      status: "UP",
      url: process.env.DATABASE_URL?.replace(/:[^@]+@/, ":***@") || "unknown",
    };
  } catch {
    checks.mysql = {
      status: "DOWN",
      url: process.env.DATABASE_URL?.replace(/:[^@]+@/, ":***@") || "unknown",
    };
  }

  try {
    const redis = await getRedisClient();
    if (redis) {
      await redis.ping();
      checks.redis = { status: "UP", url: process.env.REDIS_URL || "redis://localhost:6379" };
    } else {
      checks.redis = { status: "DOWN", url: process.env.REDIS_URL || "redis://localhost:6379" };
    }
  } catch {
    checks.redis = { status: "DOWN", url: process.env.REDIS_URL || "redis://localhost:6379" };
  }

  const io = req.app.get("io");
  checks.socketio = io
    ? { status: "UP", connections: io.engine?.clientsCount || 0 }
    : { status: "DOWN" };

  checks.status =
    checks.mysql.status === "UP" && checks.redis.status === "UP" ? "healthy" : "degraded";

  res.json(checks);
});

// 5. Swagger UI Docs
app.use(
  "/api/docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    customCss: ".swagger-ui .topbar { display: none }",
    customSiteTitle: "NRW Monitor API Docs",
  })
);

// 6. Application Routes
app.use("/api/auth/login", loginLimiter);
app.use("/api/auth", authRouter);

app.use("/api/nodes", optionalAuth, nodesBulkRouter);
app.use("/api/nodes", optionalAuth, nodesRouter);
app.use("/api/node-types", optionalAuth, nodeTypesRouter);
app.use("/api/meter-types", optionalAuth, meterTypesRouter);
app.use("/api/readings", optionalAuth, readingsRouter);
app.use("/api/edges", optionalAuth, edgesRouter);
app.use("/api/totals", optionalAuth, totalsRouter);
app.use("/api/zones", optionalAuth, zonesRouter);
app.use("/api/annotations", optionalAuth, annotationsRouter);
app.use("/api/import", importRouter);
app.use("/api/nrw-calculations", optionalAuth, nrwCalculationRouter);
app.use("/api/export", exportRouter);

app.use("/api", validationRouter);

// Option tambahan: Tambahkan global error handling middleware di bagian paling akhir
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    success: false,
    error: err.message || "Internal Server Error",
  });
});

export default app;
