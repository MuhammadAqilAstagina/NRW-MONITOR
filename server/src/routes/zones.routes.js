const express = require('express');
const router = express.Router();
const { apiResponse } = require('../utils/formatters');
const { zone: zoneService } = require('../services');
const { NotFoundError, ValidationError, ConflictError } = require('../utils/errors');
const { requireRole } = require('../middleware/auth');

function getActorId(req) {
  return req.user?.id || 'ANONYMOUS';
}

function handleError(res, error) {
  if (error instanceof NotFoundError) return apiResponse(res, { success: false, error: error.message, status: 404 });
  if (error instanceof ValidationError) return apiResponse(res, { success: false, error: error.message, status: 400 });
  if (error instanceof ConflictError) return apiResponse(res, { success: false, error: error.message, status: 409 });
  console.error('Zone route error:', error);
  return apiResponse(res, { success: false, error: error.message || 'Internal server error', status: 500 });
}

router.get('/', async (req, res) => {
  try {
    const zones = await zoneService.getZones();
    apiResponse(res, { data: zones });
  } catch (error) {
    handleError(res, error);
  }
});

router.get('/:id', async (req, res) => {
  try {
    const zone = await zoneService.getZoneById(req.params.id);
    apiResponse(res, { data: zone });
  } catch (error) {
    handleError(res, error);
  }
});

router.post('/', requireRole('ADMIN'), async (req, res) => {
  try {
    const actorId = getActorId(req);
    const zone = await zoneService.createZone(req.body, actorId);
    apiResponse(res, { data: zone, status: 201 });
  } catch (error) {
    handleError(res, error);
  }
});

router.put('/:id', requireRole('ADMIN'), async (req, res) => {
  try {
    const actorId = getActorId(req);
    const zone = await zoneService.updateZone(req.params.id, req.body, actorId);
    apiResponse(res, { data: zone });
  } catch (error) {
    handleError(res, error);
  }
});

router.delete('/:id', requireRole('ADMIN'), async (req, res) => {
  try {
    const actorId = getActorId(req);
    const result = await zoneService.deleteZone(req.params.id, actorId);
    apiResponse(res, { data: result });
  } catch (error) {
    handleError(res, error);
  }
});

module.exports = router;
