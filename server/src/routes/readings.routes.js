const express = require('express');
const router = express.Router();
const { apiResponse } = require('../utils/formatters');
const { reading: readingService } = require('../services');
const { NotFoundError, ValidationError } = require('../utils/errors');
const { requireRole } = require('../middleware/auth');
const { node: nodeRepository } = require('../repositories');

function getActorId(req) {
  return req.user?.id || 'ANONYMOUS';
}

function handleError(res, error) {
  if (error instanceof NotFoundError) return apiResponse(res, { success: false, error: error.message, status: 404 });
  if (error instanceof ValidationError) return apiResponse(res, { success: false, error: error.message, status: 400 });
  console.error('Reading route error:', error);
  return apiResponse(res, { success: false, error: error.message || 'Internal server error', status: 500 });
}

router.get('/:nodeId', async (req, res) => {
  try {
    const reading = await readingService.getReadingByNodeId(req.params.nodeId);
    apiResponse(res, { data: reading });
  } catch (error) {
    handleError(res, error);
  }
});

router.put('/:nodeId', requireRole('ADMIN'), async (req, res) => {
  try {
    const actorId = getActorId(req);
    const reading = await readingService.upsertReading(req.params.nodeId, req.body, actorId);

    const io = req.app.get('io');
    if (io) {
      const node = await nodeRepository.findById(Number(req.params.nodeId));
      if (node?.zoneId) {
        io.to('zone:' + node.zoneId).emit('reading:updated', reading);
        io.to('zone:' + node.zoneId).emit('totals:update');
      } else {
        io.emit('reading:updated', reading);
        io.emit('totals:update');
      }
    }

    apiResponse(res, { data: reading });
  } catch (error) {
    handleError(res, error);
  }
});

module.exports = router;
