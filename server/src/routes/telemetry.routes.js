const express = require('express');
const router = express.Router();
const { apiResponse } = require('../utils/formatters');
const { telemetry: telemetryService } = require('../services');
const { requireSimulatorAuth } = require('../middleware/auth');
const { handleError } = require('../middleware/errorHandler');
const { ValidationError } = require('../utils/errors');

// Validation helper for telemetry data
function validateTelemetryData(data) {
  const errors = [];
  
  // Required: nodeId
  if (!data.nodeId || typeof data.nodeId !== 'string' || data.nodeId.trim().length === 0) {
    errors.push('nodeId is required and must be a non-empty string');
  }
  
  // Optional numeric fields - validate type if provided
  const numericFields = ['flowRate', 'pressure', 'temperature', 'batteryLevel', 'valvePosition'];
  for (const field of numericFields) {
    if (data[field] !== undefined && data[field] !== null) {
      const num = Number(data[field]);
      if (isNaN(num)) {
        errors.push(`${field} must be a valid number`);
      } else if (num < 0) {
        errors.push(`${field} must be non-negative`);
      }
    }
  }
  
  // Optional integer fields
  const intFields = ['signalStrength'];
  for (const field of intFields) {
    if (data[field] !== undefined && data[field] !== null) {
      const num = Number(data[field]);
      if (isNaN(num) || !Number.isInteger(num)) {
        errors.push(`${field} must be a valid integer`);
      }
    }
  }
  
  // Optional enum fields
  const validPumpStatuses = ['ON', 'OFF', 'OFFLINE', 'ERROR'];
  if (data.pumpStatus && !validPumpStatuses.includes(data.pumpStatus)) {
    errors.push(`pumpStatus must be one of: ${validPumpStatuses.join(', ')}`);
  }
  
  const validQualities = ['GOOD', 'FAIR', 'POOR', 'ERROR'];
  if (data.quality && !validQualities.includes(data.quality)) {
    errors.push(`quality must be one of: ${validQualities.join(', ')}`);
  }
  
  // Optional string field
  if (data.source && typeof data.source !== 'string') {
    errors.push('source must be a string');
  }
  
  return errors;
}

router.post('/ingest', requireSimulatorAuth, async (req, res) => {
  try {
    const { nodeId, flowRate, pressure, pumpStatus, temperature, batteryLevel, signalStrength, quality, valvePosition, rawPayload } = req.body;

    // Validate request body
    const validationErrors = validateTelemetryData(req.body);
    if (validationErrors.length > 0) {
      throw new ValidationError(`Validation failed: ${validationErrors.join('; ')}`);
    }

    const result = await telemetryService.ingestTelemetry({
      nodeIdCode: String(nodeId).trim(),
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
      if (node?.zoneId) {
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