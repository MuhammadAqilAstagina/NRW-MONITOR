import express, { type Request, type Response } from "express";
import { apiResponse } from "../utils/formatters.ts";
import { zone as zoneService } from "../services/index.ts";
import { authenticate, requireRole, getActorId } from "../middleware/auth.ts";
import { handleError } from "../middleware/errorHandler.ts";
import { cacheGet, cacheSet, cacheDelPattern, CACHE_TTL, CACHE_KEYS } from "../lib/redis.ts";

const router = express.Router();

// GET /zones - List all zones (public)
router.get("/", async (req: Request<Record<string, string>>, res: Response) => {
  try {
    // Mengambil query dari request, misal: /zones?status=active
    const cacheKey = CACHE_KEYS.ZONES();

    // Try cache first
    const cached = await cacheGet(cacheKey);
    if (cached) {
      return apiResponse(res, { data: cached });
    }

    // Cache miss - fetch from DB
    const zones = await zoneService.getZones();

    // Store in cache
    await cacheSet(cacheKey, zones, CACHE_TTL.ZONES);

    apiResponse(res, { data: zones });
  } catch (error) {
    handleError(res, error);
  }
});

// GET /zones/:id - Get zone by ID (public)
router.get("/:id", async (req: Request<Record<string, string>>, res: Response) => {
  try {
    const zone = await zoneService.getZoneById(req.params.id);
    apiResponse(res, { data: zone });
  } catch (error) {
    handleError(res, error);
  }
});

// POST /zones - Create zone (admin only)
router.post(
  "/",
  authenticate,
  requireRole("OPERATOR"),
  async (req: Request<Record<string, string>>, res: Response) => {
    try {
      const actorId = getActorId(req);
      const zone = await zoneService.createZone(req.body, actorId);

      // Invalidate cache
      await cacheDelPattern("nrw:zones:*");

      apiResponse(res, { data: zone, status: 201 });
    } catch (error) {
      handleError(res, error);
    }
  }
);

// PUT /zones/:id - Update zone (admin only)
router.put(
  "/:id",
  authenticate,
  requireRole("OPERATOR"),
  async (req: Request<Record<string, string>>, res: Response) => {
    try {
      const actorId = getActorId(req);
      const zone = await zoneService.updateZone(req.params.id, req.body, actorId);

      // Invalidate cache
      await cacheDelPattern("nrw:zones:*");

      apiResponse(res, { data: zone });
    } catch (error) {
      handleError(res, error);
    }
  }
);

// DELETE /zones/:id - Soft delete zone (admin only)
router.delete(
  "/:id",
  authenticate,
  requireRole("OPERATOR"),
  async (req: Request<Record<string, string>>, res: Response) => {
    try {
      const actorId = getActorId(req);
      const result = await zoneService.deleteZone(req.params.id, actorId);

      // Invalidate cache
      await cacheDelPattern("nrw:zones:*");

      apiResponse(res, { data: result });
    } catch (error) {
      handleError(res, error);
    }
  }
);

export default router;
