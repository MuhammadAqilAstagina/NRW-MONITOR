import express, { type Request, type Response } from "express";
import { apiResponse } from "../utils/formatters.ts";
import { meterType as meterTypeService } from "../services/index.ts";
import { requireRole } from "../middleware/auth.ts";
import { handleError } from "../middleware/errorHandler.ts";

const router = express.Router();

router.get("/", async (req: Request<Record<string, string>>, res: Response) => {
  try {
    const meterTypes = await meterTypeService.getMeterTypes();
    apiResponse(res, { data: meterTypes });
  } catch (error) {
    handleError(res, error);
  }
});

router.get("/:id", async (req: Request<Record<string, string>>, res: Response) => {
  try {
    const meterType = await meterTypeService.getMeterTypeById(req.params.id);
    apiResponse(res, { data: meterType });
  } catch (error) {
    handleError(res, error);
  }
});

router.post(
  "/",
  requireRole("OPERATOR"),
  async (req: Request<Record<string, string>>, res: Response) => {
    try {
      const meterType = await meterTypeService.createMeterType(req.body);
      apiResponse(res, { data: meterType, status: 201 });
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
      const meterType = await meterTypeService.updateMeterType(req.params.id, req.body);
      apiResponse(res, { data: meterType });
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
      const result = await meterTypeService.deleteMeterType(req.params.id);
      apiResponse(res, { data: result });
    } catch (error) {
      handleError(res, error);
    }
  }
);

export default router;
