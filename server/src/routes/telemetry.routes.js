const express = require('express');
const router = express.Router();
const { apiResponse } = require('../utils/formatters');
const { telemetry: telemetryService } = require('../services');
const { requireSimulatorAuth } = require('../middleware/auth');
const { NotFoundError, ValidationError } = require('../utils/errors');

function handleError(res, error) {
  if (error instanceof NotFoundError) return apiResponse(res, { success: false, error: error.message, status: 404 });
  if (error instanceof ValidationError) return apiResponse(res, { success: false, error: error.message, status: 400 });
  console.error('Telemetry route error:', error);
  return apiResponse(res, { success: false, error: error.message || 'Internal server error', status: 500 });
}

router.post('/ingest', requireSimulatorAuth, async (req, res) => {
  try {
    const { nodeId, flowRate, pressure, pumpStatus, temperature, batteryLevel, signalStrength, quality, valvePosition, rawPayload } = req.body;

    if (!nodeId) throw new ValidationError('nodeId required');

    const result = await telemetryService.ingestTelemetry({
      nodeIdCode: String(nodeId),
      flowRate,
      pressure,
      pumpStatus,
      temperature,
      batteryLevel,
      signalStrength,
      quality,
      valvePosition,
      source: 'HTTP',
      rawPayload,
    });

    const io = req.app.get('io');
    if (io && result.nodeUpdated && result.log) {
      const node = await require('../repositories').node.findByNodeId(String(nodeId));
      if (node && node.zoneId) {
        io.to(`zone:${node.zoneId}`).emit('telemetry:update', {
          nodeId: node.id,
          nodeIdCode: node.nodeId,
          flowRate: result.log.flowRate,
          pressure: result.log.pressure,
          pumpStatus: result.log.pumpStatus,
          recordedAt: result.log.recordedAt,
          alerts: result.alerts || [],
        });
      }
    }

    apiResponse(res, { data: result.log, status: 201, meta: { locked: result.locked } });
  } catch (error) {
    handleError(res, error);
  }
});

router.get('/history/:nodeId', async (req, res) => {
  try {
    const { limit, startDate, endDate } = req.query;
    const logs = await telemetryService.getTelemetryHistory(req.params.nodeId, {
      limit: limit ? Number(limit) : 100,
      startDate,
      endDate,
    });
    apiResponse(res, { data: logs });
  } catch (error) {
    handleError(res, error);
  }
});

router.get('/aggregates/:nodeId', async (req, res) => {
  try {
    const { period = 'HOURLY', limit, startDate, endDate } = req.query;
    const aggregates = await telemetryService.getTelemetryAggregates(req.params.nodeId, period, {
      limit: limit ? Number(limit) : undefined,
      startDate,
      endDate,
    });
    apiResponse(res, { data: aggregates });
  } catch (error) {
    handleError(res, error);
  }
});

router.get('/latest/:nodeId', async (req, res) => {
  try {
    const latest = await telemetryService.getLatestTelemetry(req.params.nodeId);
    apiResponse(res, { data: latest });
  } catch (error) {
    handleError(res, error);
  }
});

module.exports = router;