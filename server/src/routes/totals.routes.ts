import express, { type Request, type Response } from "express";
import { calculateTotals } from "../services/calculation.service.ts";
import prisma from "../lib/prisma.ts";
import { apiResponse } from "../utils/formatters.ts";
import { handleError } from "../middleware/errorHandler.ts";
import { cacheGet, cacheSet, CACHE_TTL, CACHE_KEYS } from "../lib/redis.ts";

const router = express.Router();

router.get("/", async (req: Request<Record<string, string>>, res: Response) => {
  try {
    const { zoneId } = req.query;
    const cacheKey = CACHE_KEYS.TOTALS(zoneId);

    const cached = await cacheGet(cacheKey);
    if (cached) {
      return apiResponse(res, { data: cached });
    }

    const totals = await calculateTotals(prisma, zoneId);
    totals.source = "manual";

    await cacheSet(cacheKey, totals, CACHE_TTL.TOTALS);
    apiResponse(res, { data: totals });
  } catch (error) {
    handleError(res, error);
  }
});

export default router;
