const express = require('express');
const router = express.Router();
const { apiResponse } = require('../utils/formatters');
const { zone: zoneService } = require('../services');
const { authenticate, requireRole } = require('../middleware/auth');
const { handleError } = require('../middleware/errorHandler');
const { cacheGet, cacheSet, cacheDelPattern, CACHE_TTL, CACHE_KEYS } = require('../lib/redis');

function getActorId(req) {
  return req.user?.id || 'ANONYMOUS';
}

// GET /zones - List all zones (public)
router.get('/', async (req, res) => {
  try {
    const cacheKey = CACHE_KEYS.ZONES();
    
    // Try cache first
    const cached = await cacheGet(cacheKey);
    if (cached) {
      return apiResponse(res, { data: cached });
    }
    
    // Cache miss - fetch from DB
    const zones = await zoneService.getZones();
    
    // Store in cache
    await cacheSet(cacheKey, zones, CACHE_TTL.ZONES);
    
    apiResponse(res, { data: zones });
  } catch (error) {
    handleError(res, error);
  }
});

// GET /zones/:id - Get zone by ID (public)
router.get('/:id', async (req, res) => {
  try {
    const zone = await zoneService.getZoneById(req.params.id);
    apiResponse(res, { data: zone });
  } catch (error) {
    handleError(res, error);
  }
});

// POST /zones - Create zone (admin only)
router.post('/', authenticate, requireRole('ADMIN'), async (req, res) => {
  try {
    const actorId = getActorId(req);
    const zone = await zoneService.createZone(req.body, actorId);
    
    // Invalidate cache
    await cacheDelPattern('zones:*');
    
    apiResponse(res, { data: zone, status: 201 });
  } catch (error) {
    handleError(res, error);
  }
});

// PUT /zones/:id - Update zone (admin only)
router.put('/:id', authenticate, requireRole('ADMIN'), async (req, res) => {
  try {
    const actorId = getActorId(req);
    const zone = await zoneService.updateZone(req.params.id, req.body, actorId);
    
    // Invalidate cache
    await cacheDelPattern('zones:*');
    
    apiResponse(res, { data: zone });
  } catch (error) {
    handleError(res, error);
  }
});

// DELETE /zones/:id - Soft delete zone (admin only)
router.delete('/:id', authenticate, requireRole('ADMIN'), async (req, res) => {
  try {
    const actorId = getActorId(req);
    const result = await zoneService.deleteZone(req.params.id, actorId);
    
    // Invalidate cache
    await cacheDelPattern('zones:*');
    
    apiResponse(res, { data: result });
  } catch (error) {
    handleError(res, error);
  }
});

module.exports = router;
