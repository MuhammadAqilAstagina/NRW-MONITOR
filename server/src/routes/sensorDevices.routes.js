const express = require('express');
const router = express.Router();
const { apiResponse } = require('../utils/formatters');
const { sensorDevice: sensorDeviceService } = require('../services');
const { authenticate, requireRole } = require('../middleware/auth');
const { handleError } = require('../middleware/errorHandler');

function getActorId(req) {
  return req.user?.id || 'ANONYMOUS';
}

// GET /sensor-devices - List sensor devices
router.get('/', authenticate, async (req, res) => {
  try {
    const { nodeId } = req.query;
    const devices = await sensorDeviceService.getSensorDevices(nodeId);
    apiResponse(res, { data: devices });
  } catch (error) {
    handleError(res, error);
  }
});

// GET /sensor-devices/:id - Get sensor device by ID
router.get('/:id', authenticate, async (req, res) => {
  try {
    const device = await sensorDeviceService.getSensorDeviceById(req.params.id);
    apiResponse(res, { data: device });
  } catch (error) {
    handleError(res, error);
  }
});

// POST /sensor-devices - Create sensor device (admin only)
router.post('/', authenticate, requireRole('ADMIN'), async (req, res) => {
  try {
    const actorId = getActorId(req);
    const device = await sensorDeviceService.createSensorDevice(req.body, actorId);
    apiResponse(res, { data: device, status: 201 });
  } catch (error) {
    handleError(res, error);
  }
});

// PUT /sensor-devices/:id - Update sensor device (admin only)
router.put('/:id', authenticate, requireRole('ADMIN'), async (req, res) => {
  try {
    const actorId = getActorId(req);
    const device = await sensorDeviceService.updateSensorDevice(req.params.id, req.body, actorId);
    apiResponse(res, { data: device });
  } catch (error) {
    handleError(res, error);
  }
});

// DELETE /sensor-devices/:id - Soft delete sensor device (admin only)
router.delete('/:id', authenticate, requireRole('ADMIN'), async (req, res) => {
  try {
    const actorId = getActorId(req);
    const result = await sensorDeviceService.deleteSensorDevice(req.params.id, actorId);
    apiResponse(res, { data: result });
  } catch (error) {
    handleError(res, error);
  }
});

module.exports = router;
