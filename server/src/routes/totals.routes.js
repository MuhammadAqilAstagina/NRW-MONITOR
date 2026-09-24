import express from "express";
import { calculateTotals } from "../services/calculation.service.js";
import prisma from "../lib/prisma.js";
import { apiResponse } from "../utils/formatters.js";
import { handleError } from "../middleware/errorHandler.js";
import { cacheGet, cacheSet, CACHE_TTL, CACHE_KEYS } from "../lib/redis.js";

const router = express.Router();

router.get("/", async (req, res) => {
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
