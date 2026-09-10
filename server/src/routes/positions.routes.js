const express = require('express');
const router = express.Router();
const { apiResponse } = require('../utils/formatters');
const { position: positionService } = require('../services');
const { requireRole } = require('../middleware/auth');
const { handleError } = require('../middleware/errorHandler');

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
