import express from "express";
import { authenticate } from "../middleware/auth.js";
import { exportService } from "../services/index.js";

const router = express.Router();

/**
 * @swagger
 * /export/readings:
 *   get:
 *     summary: Export readings to CSV
 *     tags: [Export]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: zoneId
 *         schema: { type: 'integer' }
 *         description: Optional zone ID filter
 *     responses:
 *       200:
 *         description: CSV file download
 *         content:
 *           text/csv:
 *             schema:
 *               type: string
 */
router.get("/readings", authenticate, async (req, res) => {
  try {
    const { zoneId } = req.query;
    const csv = await exportService.exportReadingsToCsv(zoneId);
    res.setHeader("Content-Type", "text/csv");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="nrw-readings-${new Date().toISOString().slice(0, 10)}.csv"`
    );
    res.send(csv);
  } catch (error) {
    console.error("Export readings error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @swagger
 * /export/nrw-history:
 *   get:
 *     summary: Export NRW history to Excel
 *     tags: [Export]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: zoneId
 *         schema: { type: 'integer' }
 *         description: Optional zone ID filter
 *     responses:
 *       200:
 *         description: XLSX file download
 *         content:
 *           application/vnd.openxmlformats-officedocument.spreadsheetml.sheet:
 *             schema:
 *               type: string
 *               format: binary
 */
router.get("/nrw-history", authenticate, async (req, res) => {
  try {
    const { zoneId } = req.query;
    const buffer = await exportService.exportNrwHistoryToExcel(zoneId);
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="nrw-history-${new Date().toISOString().slice(0, 10)}.xlsx"`
    );
    res.send(buffer);
  } catch (error) {
    console.error("Export NRW history error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get("/nodes", authenticate, async (req, res) => {
  try {
    const { zoneId } = req.query;
    const csv = await exportService.exportNodesToCsv(zoneId);
    res.setHeader("Content-Type", "text/csv");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="nodes-${new Date().toISOString().slice(0, 10)}.csv"`
    );
    res.send(csv);
  } catch (error) {
    console.error("Export nodes error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get("/zones", authenticate, async (req, res) => {
  try {
    const csv = await exportService.exportZonesToCsv();
    res.setHeader("Content-Type", "text/csv");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="zones-${new Date().toISOString().slice(0, 10)}.csv"`
    );
    res.send(csv);
  } catch (error) {
    console.error("Export zones error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
