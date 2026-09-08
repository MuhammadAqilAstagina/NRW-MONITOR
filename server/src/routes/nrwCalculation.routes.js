const express = require('express');
const router = express.Router();
const { apiResponse } = require('../utils/formatters');
const { requireRole } = require('../middleware/auth');
const { ValidationError } = require('../utils/errors');
const nrwCalcService = require('../services/nrwCalculation.service');
const thresholdService = require('../services/threshold.service');

function getActorId(req) {
  return req.user?.id || 'ANONYMOUS';
}

function handleError(res, error) {
  if (error instanceof ValidationError) return apiResponse(res, { success: false, error: error.message, status: 400 });
  console.error('NRW Calculation route error:', error);
  return apiResponse(res, { success: false, error: error.message || 'Internal server error', status: 500 });
}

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
router.post('/compute', requireRole('ADMIN'), async (req, res) => {
  try {
    const { zoneId, periodStart, periodEnd } = req.body;
    if (!periodStart || !periodEnd) throw new ValidationError('periodStart & periodEnd required');
    const actorId = getActorId(req);
    const calc = await nrwCalcService.computeAndStoreNrw(zoneId, periodStart, periodEnd, actorId);
    apiResponse(res, { data: calc });
  } catch (error) {
    handleError(res, error);
  }
});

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
router.get('/history', async (req, res) => {
  try {
    const { zoneId } = req.query;
    const history = await nrwCalcService.getHistory(zoneId);
    apiResponse(res, { data: history });
  } catch (error) {
    handleError(res, error);
  }
});

/**
 * @swagger
 * /nrw-calculations/thresholds/status:
 *   get:
 *     summary: Get threshold evaluation status for a zone
 *     tags: [NRW Calculations]
 *     parameters:
 *       - in: query
 *         name: zoneId
 *         required: true
 *         schema: { type: 'integer' }
 *     responses:
 *       200:
 *         description: Zone threshold status with node alerts
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: 'boolean' }
 *                 data: { $ref: '#/components/schemas/ZoneThresholdStatus' }
 */
router.get('/thresholds/status', async (req, res) => {
  try {
    const { zoneId } = req.query;
    if (!zoneId) throw new ValidationError('zoneId query param required');
    const status = await thresholdService.getZoneThresholdStatus(zoneId);
    apiResponse(res, { data: status });
  } catch (error) {
    handleError(res, error);
  }
});

module.exports = router;
