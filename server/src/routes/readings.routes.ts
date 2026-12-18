import express, { type Request, type Response } from "express";
import { apiResponse } from "../utils/formatters.ts";
import { reading as readingService } from "../services/index.ts";
import { requireRole, getActorId } from "../middleware/auth.ts";
import { handleError } from "../middleware/errorHandler.ts";
import { node as nodeRepository } from "../repositories/index.ts";
import { cacheDelPattern } from "../lib/redis.ts";

const router = express.Router();

router.get("/:nodeId", async (req: Request<Record<string, string>>, res: Response) => {
  try {
    const reading = await readingService.getReadingByNodeId(req.params.nodeId);
    apiResponse(res, { data: reading });
  } catch (error) {
    handleError(res, error);
  }
});

router.put(
  "/:nodeId",
  requireRole("OPERATOR"),
  async (req: Request<Record<string, string>>, res: Response) => {
    try {
      const actorId = getActorId(req);
      const reading = await readingService.upsertReading(req.params.nodeId, req.body, actorId);

      await cacheDelPattern("nrw:nodes:*");
      await cacheDelPattern("nrw:totals:*");

      const io = req.app.get("io");
      if (io) {
        const node = await nodeRepository.findById<{ zoneId: number | null }>(
          Number(req.params.nodeId)
        );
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
  }
);

export default router;
