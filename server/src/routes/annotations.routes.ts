import express, { type Request, type Response } from "express";
import { apiResponse } from "../utils/formatters.ts";
import { annotation as annotationService } from "../services/index.ts";
import { requireRole } from "../middleware/auth.ts";
import { handleError } from "../middleware/errorHandler.ts";

const router = express.Router();

router.get("/", async (req: Request<Record<string, string>>, res: Response) => {
  try {
    const { zoneId } = req.query;
    const annotations = await annotationService.getAnnotations(zoneId);
    apiResponse(res, { data: annotations });
  } catch (error) {
    handleError(res, error);
  }
});

router.post(
  "/",
  requireRole("OPERATOR"),
  async (req: Request<Record<string, string>>, res: Response) => {
    try {
      const annotation = await annotationService.createAnnotation(req.body);
      const io = req.app.get("io");
      if (io && annotation.zoneId)
        io.to("zone:" + annotation.zoneId).emit("annotation:created", annotation);
      apiResponse(res, { data: annotation, status: 201 });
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
      const annotation = await annotationService.updateAnnotation(req.params.id, req.body);
      const io = req.app.get("io");
      if (io && annotation.zoneId)
        io.to("zone:" + annotation.zoneId).emit("annotation:updated", annotation);
      apiResponse(res, { data: annotation });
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
      const result = await annotationService.deleteAnnotation(req.params.id);
      const io = req.app.get("io");
      if (io) io.emit("annotation:deleted", { id: Number(req.params.id) });
      apiResponse(res, { data: result });
    } catch (error) {
      handleError(res, error);
    }
  }
);

export default router;
