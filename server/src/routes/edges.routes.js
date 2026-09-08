const express = require('express');
const router = express.Router();
const { apiResponse } = require('../utils/formatters');
const { edge: edgeService } = require('../services');
const { NotFoundError, ValidationError, ConflictError } = require('../utils/errors');
const { requireRole } = require('../middleware/auth');

function getActorId(req) {
  return req.user?.id || 'ANONYMOUS';
}

function handleError(res, error) {
  if (error instanceof NotFoundError) return apiResponse(res, { success: false, error: error.message, status: 404 });
  if (error instanceof ValidationError) return apiResponse(res, { success: false, error: error.message, status: 400 });
  if (error instanceof ConflictError) return apiResponse(res, { success: false, error: error.message, status: 409 });
  console.error('Edge route error:', error);
  return apiResponse(res, { success: false, error: error.message || 'Internal server error', status: 500 });
}

router.get('/', async (req, res) => {
  try {
    const { zoneId } = req.query;
    const edges = await edgeService.getEdges(zoneId);
    apiResponse(res, { data: edges });
  } catch (error) {
    handleError(res, error);
  }
});

router.post('/', requireRole('ADMIN'), async (req, res) => {
  try {
    const actorId = getActorId(req);
    const edge = await edgeService.createEdge(req.body, actorId);
    const io = req.app.get('io');
    if (io) io.emit('edge:created', edge);
    apiResponse(res, { data: edge, status: 201 });
  } catch (error) {
    handleError(res, error);
  }
});

router.put('/:id', requireRole('ADMIN'), async (req, res) => {
  try {
    const actorId = getActorId(req);
    const edge = await edgeService.updateEdge(req.params.id, req.body, actorId);
    const io = req.app.get('io');
    if (io) io.emit('edge:updated', edge);
    apiResponse(res, { data: edge });
  } catch (error) {
    handleError(res, error);
  }
});

router.delete('/:id', requireRole('ADMIN'), async (req, res) => {
  try {
    const actorId = getActorId(req);
    const result = await edgeService.deleteEdge(req.params.id, actorId);
    const io = req.app.get('io');
    if (io) io.emit('edge:deleted', { id: Number(req.params.id) });
    apiResponse(res, { data: result });
  } catch (error) {
    handleError(res, error);
  }
});

module.exports = router;
