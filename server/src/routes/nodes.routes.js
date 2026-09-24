import express from "express";
import { apiResponse } from "../utils/formatters.js";
import { node as nodeService } from "../services/index.js";
import { requireRole, getActorId } from "../middleware/auth.js";
import { handleError } from "../middleware/errorHandler.js";
import { cacheGet, cacheSet, cacheDelPattern, CACHE_TTL, CACHE_KEYS } from "../lib/redis.js";
import { ValidationError } from "../utils/errors.js";

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const { zoneId } = req.query;
    const cacheKey = CACHE_KEYS.NODES(zoneId);

    // Try cache first
    const cached = await cacheGet(cacheKey);
    if (cached) {
      return apiResponse(res, { data: cached });
    }

    // Cache miss - fetch from DB
    const nodes = await nodeService.getNodes(zoneId ? Number(zoneId) : null);

    // Store in cache
    await cacheSet(cacheKey, nodes, CACHE_TTL.NODES);

    apiResponse(res, { data: nodes });
  } catch (error) {
    handleError(res, error);
  }
});

router.get("/:id", async (req, res) => {
  try {
    const node = await nodeService.getNodeById(req.params.id);
    apiResponse(res, { data: node });
  } catch (error) {
    handleError(res, error);
  }
});

router.post("/", requireRole("ADMIN"), async (req, res) => {
  try {
    const actorId = getActorId(req);
    const node = await nodeService.createNode(req.body, actorId);

    // Invalidate caches
    await cacheDelPattern("nrw:nodes:*");
    await cacheDelPattern("nrw:totals:*");

    const io = req.app.get("io");
    if (io && node.zoneId) io.to("zone:" + node.zoneId).emit("node:created", node);
    apiResponse(res, { data: node, status: 201 });
  } catch (error) {
    handleError(res, error);
  }
});

router.put("/:id", requireRole("ADMIN"), async (req, res) => {
  try {
    const actorId = getActorId(req);
    const node = await nodeService.updateNode(req.params.id, req.body, actorId);

    // Invalidate caches
    await cacheDelPattern("nrw:nodes:*");
    await cacheDelPattern("nrw:totals:*");

    const io = req.app.get("io");
    if (io && node.zoneId) io.to("zone:" + node.zoneId).emit("node:updated", node);
    apiResponse(res, { data: node });
  } catch (error) {
    handleError(res, error);
  }
});

router.delete("/:id", requireRole("ADMIN"), async (req, res) => {
  try {
    const actorId = getActorId(req);
    const result = await nodeService.softDeleteNode(req.params.id, actorId);

    // Invalidate caches
    await cacheDelPattern("nrw:nodes:*");
    await cacheDelPattern("nrw:edges:*");
    await cacheDelPattern("nrw:totals:*");

    const io = req.app.get("io");
    if (io) {
      const payload = { id: Number(req.params.id) };
      if (result.zoneId) io.to("zone:" + result.zoneId).emit("node:deleted", payload);
      else io.emit("node:deleted", payload);
    }
    apiResponse(res, { data: result });
  } catch (error) {
    handleError(res, error);
  }
});

router.delete("/:id/hard", requireRole("ADMIN"), async (req, res) => {
  try {
    const result = await nodeService.hardDeleteNode(req.params.id);
    await cacheDelPattern("nrw:nodes:*");
    await cacheDelPattern("nrw:edges:*");
    await cacheDelPattern("nrw:totals:*");
    const io = req.app.get("io");
    if (io) {
      const payload = { id: Number(req.params.id) };
      if (result.zoneId) io.to("zone:" + result.zoneId).emit("node:deleted", payload);
      else io.emit("node:deleted", payload);
    }
    apiResponse(res, { data: result });
  } catch (error) {
    handleError(res, error);
  }
});

router.put("/:id/position", requireRole("ADMIN"), async (req, res) => {
  try {
    const actorId = getActorId(req);
    const { posX, posY } = req.body;
    if (posX === undefined || posY === undefined) throw new ValidationError("posX & posY required");
    const node = await nodeService.updatePosition(req.params.id, posX, posY, actorId);
    await cacheDelPattern("nrw:nodes:*");
    const io = req.app.get("io");
    if (io) io.emit("node:position", node);
    apiResponse(res, { data: node });
  } catch (error) {
    handleError(res, error);
  }
});

router.put("/positions/batch", requireRole("ADMIN"), async (req, res) => {
  try {
    const actorId = getActorId(req);
    const { positions } = req.body;
    const result = await nodeService.updatePositions(positions, actorId);
    await cacheDelPattern("nrw:nodes:*");
    const io = req.app.get("io");
    if (io) io.emit("nodes:positions", positions);
    apiResponse(res, { data: result });
  } catch (error) {
    handleError(res, error);
  }
});

router.put("/:id/scada-code", requireRole("ADMIN"), async (req, res) => {
  try {
    const actorId = getActorId(req);
    const { scadaCode } = req.body;
    const node = await nodeService.updateScadaCode(req.params.id, scadaCode, actorId);
    await cacheDelPattern("nrw:nodes:*");
    apiResponse(res, { data: node });
  } catch (error) {
    handleError(res, error);
  }
});

router.put("/:id/status", requireRole("ADMIN"), async (req, res) => {
  try {
    const { status } = req.body;
    if (!status) throw new ValidationError("status required");
    const node = await nodeService.setNodeStatus(req.params.id, status);

    await cacheDelPattern("nrw:nodes:*");
    await cacheDelPattern("nrw:totals:*");

    const io = req.app.get("io");
    if (io && node.zoneId) {
      io.to("zone:" + node.zoneId).emit("status:update", {
        nodeId: node.nodeId,
        status: node.status,
        isLocked: node.isLocked,
        currentFlowRate: node.currentFlowRate,
        lastDataAt: node.lastDataAt?.toISOString() || null,
      });
    }
    apiResponse(res, { data: node });
  } catch (error) {
    handleError(res, error);
  }
});

router.put("/:id/lock", requireRole("ADMIN"), async (req, res) => {
  try {
    const node = await nodeService.lockNode(req.params.id);

    await cacheDelPattern("nrw:nodes:*");

    const io = req.app.get("io");
    if (io && node.zoneId) {
      io.to("zone:" + node.zoneId).emit("status:update", {
        nodeId: node.nodeId,
        status: node.status,
        isLocked: node.isLocked,
        currentFlowRate: node.currentFlowRate,
        lastDataAt: node.lastDataAt?.toISOString() || null,
      });
    }
    apiResponse(res, { data: node });
  } catch (error) {
    handleError(res, error);
  }
});

export default router;
