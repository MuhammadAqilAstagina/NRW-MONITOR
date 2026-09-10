const express = require('express');
const router = express.Router();
const { calculateTotals, calculateTelemetryTotals } = require('../services/calculation.service');
const prisma = require('../lib/prisma');
const { apiResponse } = require('../utils/formatters');
const { cacheGet, cacheSet, CACHE_TTL } = require('../lib/redis');

router.get('/', async (req, res) => {
  try {
    const { zoneId, source = 'telemetry' } = req.query;
    const validSource = ['manual', 'telemetry', 'both'].includes(source) ? source : 'telemetry';
    const cacheKey = `totals:${zoneId || 'all'}:${validSource}`;

    const cached = await cacheGet(cacheKey);
    if (cached) {
      return apiResponse(res, { data: cached });
    }

    let totals;
    if (validSource === 'manual') {
      totals = await calculateTotals(prisma, zoneId);
      totals.source = 'manual';
    } else if (validSource === 'telemetry') {
      totals = await calculateTelemetryTotals(prisma, zoneId);
    } else {
      const manual = await calculateTotals(prisma, zoneId);
      const telemetry = await calculateTelemetryTotals(prisma, zoneId);
      totals = {
        produksi: telemetry.produksi || manual.produksi,
        distribusi: telemetry.distribusi || manual.distribusi,
        billed: manual.billed || telemetry.billed,
        pemakaian: telemetry.pemakaian || manual.pemakaian,
        rasio: telemetry.rasio || manual.rasio,
        breakdown: {
          produksiMinDistribusi: (telemetry.produksi || manual.produksi) - (telemetry.distribusi || manual.distribusi),
          distribusiMinPemakaian: (telemetry.distribusi || manual.distribusi) - (telemetry.pemakaian || manual.pemakaian),
          produksiMinPemakaian: (telemetry.produksi || manual.produksi) - (telemetry.pemakaian || manual.pemakaian),
        },
        nodeCount: manual.nodeCount,
        edgeCount: manual.edgeCount,
        perType: { ...manual.perType, ...telemetry.perType },
        source: 'both',
      };
    }

    await cacheSet(cacheKey, totals, CACHE_TTL.TOTALS);
    apiResponse(res, { data: totals });
  } catch (error) {
    apiResponse(res, { success: false, error: error.message, status: 500 });
  }
});

module.exports = router;
