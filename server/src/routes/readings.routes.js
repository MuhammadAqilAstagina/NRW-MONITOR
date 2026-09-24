import express from "express";
import { apiResponse } from "../utils/formatters.js";
import { reading as readingService } from "../services/index.js";
import { requireRole, getActorId } from "../middleware/auth.js";
import { handleError } from "../middleware/errorHandler.js";
import { node as nodeRepository } from "../repositories/index.js";
import { cacheDelPattern } from "../lib/redis.js";

const router = express.Router();

router.get("/:nodeId", async (req, res) => {
  try {
    const reading = await readingService.getReadingByNodeId(req.params.nodeId);
    apiResponse(res, { data: reading });
  } catch (error) {
    handleError(res, error);
  }
});

router.put("/:nodeId", requireRole("ADMIN"), async (req, res) => {
  try {
    const actorId = getActorId(req);
    const reading = await readingService.upsertReading(req.params.nodeId, req.body, actorId);

    await cacheDelPattern("nrw:nodes:*");
    await cacheDelPattern("nrw:totals:*");

    const io = req.app.get("io");
    if (io) {
      const node = await nodeRepository.findById(Number(req.params.nodeId));
      if (node?.zoneId) {
        io.to("zone:" + node.zoneId).emit("reading:updated", reading);
        io.to("zone:" + node.zoneId).emit("totals:update");
      } else {
        io.emit("reading:updated", reading);
        io.emit("totals:update");
      }
    }

    apiResponse(res, { data: reading });
  } catch (error) {
    handleError(res, error);
  }
});

export default router;
