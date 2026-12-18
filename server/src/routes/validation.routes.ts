import express, { type Request, type Response } from "express";
import { authenticate, requireRole } from "../middleware/auth.ts";
import { validateEntity, getDataQualitySummary, getDataQualityReport } from "../services/validation.service.ts";

const router = express.Router();

router.post(
  "/check",
  authenticate,
  requireRole("OPERATOR"),
  async (req: Request<Record<string, string>>, res: Response) => {
    try {
      const { entityType, data, context } = req.body;
      if (!entityType || !data)
        return res.status(400).json({ success: false, error: "entityType & data required" });
      const result = await validateEntity(entityType, data, context || {});
      res.json({ success: true, data: result });
    } catch (error) {
      console.error("Validation check error:", error);
      res
        .status(500)
        .json({ success: false, error: error instanceof Error ? error.message : String(error) });
    }
  }
);

router.get(
  "/data-quality/summary",
  authenticate,
  requireRole("OPERATOR"),
  async (req: Request<Record<string, string>>, res: Response) => {
    try {
      const summary = await getDataQualitySummary();
      res.json({ success: true, data: summary });
    } catch (error) {
      console.error("Data quality summary error:", error);
      res
        .status(500)
        .json({ success: false, error: error instanceof Error ? error.message : String(error) });
    }
  }
);

router.get("/data-quality/report", authenticate, requireRole("OPERATOR"), async (req, res) => {
  try {
    const report = await getDataQualityReport(req.query.zoneId as string | undefined, Number(req.query.staleMinutes) || 30, Number(req.query.iqrMultiplier) || 1.5);
    res.json({ success: true, data: report });
  } catch (error) {
    res.status(500).json({ success: false, error: error instanceof Error ? error.message : String(error) });
  }
});

export default router;
