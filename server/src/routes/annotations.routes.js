const express = require('express');
const router = express.Router();
const { apiResponse } = require('../utils/formatters');
const { annotation: annotationService } = require('../services');
const { requireRole } = require('../middleware/auth');

function handleError(res, error) {
  console.error('Annotation route error:', error);
  return apiResponse(res, { success: false, error: error.message || 'Internal server error', status: 500 });
}

router.get('/', async (req, res) => {
  try {
    const { zoneId } = req.query;
    const annotations = await annotationService.getAnnotations(zoneId);
    apiResponse(res, { data: annotations });
  } catch (error) {
    handleError(res, error);
  }
});

router.post('/', requireRole('ADMIN'), async (req, res) => {
  try {
    const annotation = await annotationService.createAnnotation(req.body);
    const io = req.app.get('io');
    if (io && annotation.zoneId) io.to('zone:' + annotation.zoneId).emit('annotation:created', annotation);
    apiResponse(res, { data: annotation, status: 201 });
  } catch (error) {
    handleError(res, error);
  }
});

router.put('/:id', requireRole('ADMIN'), async (req, res) => {
  try {
    const annotation = await annotationService.updateAnnotation(req.params.id, req.body);
    const io = req.app.get('io');
    if (io && annotation.zoneId) io.to('zone:' + annotation.zoneId).emit('annotation:updated', annotation);
    apiResponse(res, { data: annotation });
  } catch (error) {
    handleError(res, error);
  }
});

router.delete('/:id', requireRole('ADMIN'), async (req, res) => {
  try {
    const result = await annotationService.deleteAnnotation(req.params.id);
    const io = req.app.get('io');
    if (io) io.emit('annotation:deleted', { id: Number(req.params.id) });
    apiResponse(res, { data: result });
  } catch (error) {
    handleError(res, error);
  }
});

module.exports = router;
