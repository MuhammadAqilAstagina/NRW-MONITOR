import express, { type Request, type Response } from "express";
import { apiResponse } from "../utils/formatters.ts";
import { edge as edgeService } from "../services/index.ts";
import { requireRole, getActorId } from "../middleware/auth.ts";
import { handleError } from "../middleware/errorHandler.ts";
import { cacheGet, cacheSet, cacheDelPattern, CACHE_TTL, CACHE_KEYS } from "../lib/redis.ts";

const router = express.Router();

router.get("/", async (req: Request<Record<string, string>>, res: Response) => {
  try {
    const { zoneId } = req.query;
    const cacheKey = CACHE_KEYS.EDGES(zoneId);

    // Try cache first
    const cached = await cacheGet(cacheKey);
    if (cached) {
      return apiResponse(res, { data: cached });
    }

    // Cache miss - fetch from DB
    const edges = await edgeService.getEdges(zoneId);

    // Store in cache
    await cacheSet(cacheKey, edges, CACHE_TTL.EDGES);

    apiResponse(res, { data: edges });
  } catch (error) {
    handleError(res, error);
  }
});

router.post(
  "/",
  requireRole("OPERATOR"),
  async (req: Request<Record<string, string>>, res: Response) => {
    try {
      const actorId = getActorId(req);
      const edge = await edgeService.createEdge(req.body, actorId);

      // Invalidate caches
      await cacheDelPattern("nrw:edges:*");

      const io = req.app.get("io");
      if (io) io.emit("edge:created", edge);
      apiResponse(res, { data: edge, status: 201 });
    } catch (error) {
      handleError(res, error);
    }
  }
);

router.put(
  "/:id",
  requireRole("OPERATOR"),
  async (req: Request<Record<string, string>>, res: Response) => {
    try {
      const actorId = getActorId(req);
      const edge = await edgeService.updateEdge(req.params.id, req.body, actorId);

      // Invalidate caches
      await cacheDelPattern("nrw:edges:*");

      const io = req.app.get("io");
      if (io) io.emit("edge:updated", edge);
      apiResponse(res, { data: edge });
    } catch (error) {
      handleError(res, error);
    }
  }
);

router.post(
  "/bulk-create",
  requireRole("OPERATOR"),
  async (req: Request<Record<string, string>>, res: Response) => {
    try {
      const actorId = getActorId(req);
      const { edges } = req.body;
      if (!Array.isArray(edges) || edges.length === 0) {
        return res.status(400).json({ success: false, error: "edges array required" });
      }

      const result = await edgeService.bulkCreateEdges(edges, actorId);

      await cacheDelPattern("nrw:edges:*");
      await cacheDelPattern("nrw:totals:*");

      const io = req.app.get("io");
      if (io && result.created > 0) io.emit("edge:created", {});

      apiResponse(res, { data: result, status: 201 });
    } catch (error) {
      handleError(res, error);
    }
  }
);

router.get(
  "/suggest-topology",
  requireRole("OPERATOR"),
  async (req: Request<Record<string, string>>, res: Response) => {
    try {
      const { zoneId } = req.query;
      const result = await edgeService.suggestTopology(zoneId);
      apiResponse(res, { data: result });
    } catch (error) {
      handleError(res, error);
    }
  }
);

router.delete(
  "/:id",
  requireRole("OPERATOR"),
  async (req: Request<Record<string, string>>, res: Response) => {
    try {
      const actorId = getActorId(req);
      const result = await edgeService.deleteEdge(req.params.id, actorId);

      // Invalidate caches
      await cacheDelPattern("nrw:edges:*");
      await cacheDelPattern("nrw:totals:*");

      const io = req.app.get("io");
      if (io) io.emit("edge:deleted", { id: Number(req.params.id) });
      apiResponse(res, { data: result });
    } catch (error) {
      handleError(res, error);
    }
  }
);

export default router;
