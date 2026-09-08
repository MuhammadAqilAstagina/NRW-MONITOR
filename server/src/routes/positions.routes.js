const express = require('express');
const router = express.Router();
const { apiResponse } = require('../utils/formatters');
const { position: positionService } = require('../services');
const { requireRole } = require('../middleware/auth');

function handleError(res, error) {
  console.error('Position route error:', error);
  return apiResponse(res, { success: false, error: error.message || 'Internal server error', status: 500 });
}

router.post('/', requireRole('ADMIN'), async (req, res) => {
  try {
    const result = await positionService.updatePositions(req.body.positions);
    const io = req.app.get('io');
    if (io) io.emit('nodes:positions', req.body.positions);
    apiResponse(res, { data: result });
  } catch (error) {
    handleError(res, error);
  }
});

module.exports = router;
