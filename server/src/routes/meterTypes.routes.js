const express = require('express');
const router = express.Router();
const { apiResponse } = require('../utils/formatters');
const { meterType: meterTypeService } = require('../services');
const { requireRole } = require('../middleware/auth');
const { handleError } = require('../middleware/errorHandler');

router.get('/', async (req, res) => {
  try {
    const meterTypes = await meterTypeService.getMeterTypes();
    apiResponse(res, { data: meterTypes });
  } catch (error) {
    handleError(res, error);
  }
});

router.get('/:id', async (req, res) => {
  try {
    const meterType = await meterTypeService.getMeterTypeById(req.params.id);
    apiResponse(res, { data: meterType });
  } catch (error) {
    handleError(res, error);
  }
});

router.post('/', requireRole('ADMIN'), async (req, res) => {
  try {
    const meterType = await meterTypeService.createMeterType(req.body);
    apiResponse(res, { data: meterType, status: 201 });
  } catch (error) {
    handleError(res, error);
  }
});

router.put('/:id', requireRole('ADMIN'), async (req, res) => {
  try {
    const meterType = await meterTypeService.updateMeterType(req.params.id, req.body);
    apiResponse(res, { data: meterType });
  } catch (error) {
    handleError(res, error);
  }
});

router.delete('/:id', requireRole('ADMIN'), async (req, res) => {
  try {
    const result = await meterTypeService.deleteMeterType(req.params.id);
    apiResponse(res, { data: result });
  } catch (error) {
    handleError(res, error);
  }
});

module.exports = router;
