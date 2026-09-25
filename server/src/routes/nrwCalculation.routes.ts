import express, { type Request, type Response } from "express";
import { apiResponse } from "../utils/formatters.ts";
import { requireRole, getActorId } from "../middleware/auth.ts";
import { handleError } from "../middleware/errorHandler.ts";
import { nrwCalculation as nrwCalcService } from "../services/index.ts";
import { ValidationError } from "../utils/errors.ts";

const router = express.Router();

/**
 * @swagger
 * /nrw-calculations/compute:
 *   post:
 *     summary: Compute and store NRW calculation
 *     tags: [NRW Calculations]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [periodStart, periodEnd]
 *             properties:
 *               zoneId: { type: 'integer', description: 'Optional zone ID' }
 *               periodStart: { type: 'string', format: 'date' }
 *               periodEnd: { type: 'string', format: 'date' }
 *     responses:
 *       200:
 *         description: NRW calculation result
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: 'boolean' }
 *                 data: { $ref: '#/components/schemas/NrwCalculation' }
 */
router.post(
  "/compute",
  requireRole("ADMIN"),
  async (req: Request<Record<string, string>>, res: Response) => {
    try {
      const { zoneId, periodStart, periodEnd } = req.body;
      if (!periodStart || !periodEnd) throw new ValidationError("periodStart & periodEnd required");
      const actorId = getActorId(req);
      const calc = await nrwCalcService.calculateNrw(zoneId, periodStart, periodEnd, actorId);
      apiResponse(res, { data: calc });
    } catch (error) {
      handleError(res, error);
    }
  }
);

/**
 * @swagger
 * /nrw-calculations/history:
 *   get:
 *     summary: Get NRW calculation history
 *     tags: [NRW Calculations]
 *     parameters:
 *       - in: query
 *         name: zoneId
 *         schema: { type: 'integer' }
 *         description: Optional zone ID filter
 *     responses:
 *       200:
 *         description: Array of NRW calculations
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: 'boolean' }
 *                 data:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/NrwCalculation' }
 */
router.get("/history", async (req: Request<Record<string, string>>, res: Response) => {
  try {
    const { zoneId } = req.query;
    const history = await nrwCalcService.getNrwHistory(zoneId);
    apiResponse(res, { data: history });
  } catch (error) {
    handleError(res, error);
  }
});

export default router;
