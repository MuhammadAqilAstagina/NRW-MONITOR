import dotenv from "dotenv";
import path from "node:path";
// Pastikan dotenv di-load sebelum meng-import modul internal
if (process.env.NODE_ENV !== "test") {
  dotenv.config();
}

import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import cookieParser from "cookie-parser";

import prisma from "./lib/prisma.ts";
import { getRedisClient } from "./lib/redis.ts";
import { optionalAuth } from "./middleware/auth.ts";
import { swaggerSpec, swaggerUi } from "./config/swagger.ts";
import { buildRuntimeConfig } from "./config/runtime-config.ts";

import authRouter from "./routes/auth.routes.ts";
import nodesRouter from "./routes/nodes.routes.ts";
import nodeTypesRouter from "./routes/nodeTypes.routes.ts";
import meterTypesRouter from "./routes/meterTypes.routes.ts";
import readingsRouter from "./routes/readings.routes.ts";
import edgesRouter from "./routes/edges.routes.ts";
import totalsRouter from "./routes/totals.routes.ts";
import zonesRouter from "./routes/zones.routes.ts";
import annotationsRouter from "./routes/annotations.routes.ts";
import importRouter from "./routes/import.routes.ts";
import nrwCalculationRouter from "./routes/nrwCalculation.routes.ts";
import exportRouter from "./routes/export.routes.ts";
import nodesBulkRouter from "./routes/nodesBulk.routes.ts";
import validationRouter from "./routes/validation.routes.ts";

const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";
const CLIENT_DIST = process.env.CLIENT_DIST || "/app/public";
const app = express();

// 1. Core & Security Middlewares
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        "upgrade-insecure-requests": null,
      },
    },
    strictTransportSecurity: false,
    crossOriginOpenerPolicy: false,
    originAgentCluster: false,
  }),
);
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

app.get("/config.js", (_req, res) => {
  const config = JSON.stringify(buildRuntimeConfig(process.env));
  res.setHeader("Content-Type", "application/javascript; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.send(`window.__NRW_CONFIG__ = ${config};`);
});

app.use(express.static(CLIENT_DIST));

// 3. Dedicated Auth Limiter
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: "Terlalu banyak percobaan login, coba lagi nanti." },
});

interface HealthServiceStatus {
  status: string;
  url?: string;
  connections?: number;
}

interface HealthChecks {
  timestamp: string;
  mysql?: HealthServiceStatus;
  redis?: HealthServiceStatus;
  socketio?: HealthServiceStatus;
  status?: string;
}

// 4. Health Check Endpoint
app.get("/api/health", async (req, res) => {
  const checks: HealthChecks = { timestamp: new Date().toISOString() };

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
    checks.mysql?.status === "UP" && checks.redis?.status === "UP" ? "healthy" : "degraded";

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

app.use((req, res, next) => {
  if (req.method !== "GET" || req.path === "/config.js" || req.path.startsWith("/api") || req.path.startsWith("/socket.io")) {
    next();
    return;
  }
  res.sendFile(path.join(CLIENT_DIST, "index.html"), (error) => {
    if (error) next(error);
  });
});

// Option tambahan: Tambahkan global error handling middleware di bagian paling akhir
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const e = err as { stack?: string; status?: number; message?: string };
  console.error(e.stack);
  res.status(e.status || 500).json({
    success: false,
    error: e.message || "Internal Server Error",
  });
});

export default app;
