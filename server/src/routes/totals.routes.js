const express = require('express');
const router = express.Router();
const { calculateTotals } = require('../services/calculation.service');
const prisma = require('../lib/prisma');
const { apiResponse } = require('../utils/formatters');

router.get('/', async (req, res) => {
  try {
    const { zoneId } = req.query;
    const totals = await calculateTotals(prisma, zoneId);
    apiResponse(res, { data: totals });
  } catch (error) {
    apiResponse(res, { success: false, error: error.message, status: 500 });
  }
});

module.exports = router;
