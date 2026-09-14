const express = require('express');
const router = express.Router();
const { apiResponse } = require('../utils/formatters');
const { node: nodeService } = require('../services');
const { requireRole, getActorId } = require('../middleware/auth');
const { handleError } = require('../middleware/errorHandler');
const { cacheGet, cacheSet, cacheDel, cacheDelPattern, CACHE_TTL, CACHE_KEYS } = require('../lib/redis');
const { ValidationError } = require('../utils/errors');

router.get('/', async (req, res) => {
  try {
    const { zoneId } = req.query;
    const cacheKey = CACHE_KEYS.NODES(zoneId);
    
    // Try cache first
    const cached = await cacheGet(cacheKey);
    if (cached) {
      return apiResponse(res, { data: cached });
    }
    
    // Cache miss - fetch from DB
    const nodes = await nodeService.getNodes(zoneId ? Number(zoneId) : null);
    
    // Store in cache
    await cacheSet(cacheKey, nodes, CACHE_TTL.NODES);
    
    apiResponse(res, { data: nodes });
  } catch (error) {
    handleError(res, error);
  }
});

router.get('/:id', async (req, res) => {
  try {
    const node = await nodeService.getNodeById(req.params.id);
    apiResponse(res, { data: node });
  } catch (error) {
    handleError(res, error);
  }
});

router.post('/', requireRole('ADMIN'), async (req, res) => {
  try {
    const actorId = getActorId(req);
    const node = await nodeService.createNode(req.body, actorId);
    
    // Invalidate caches
    await cacheDelPattern('nodes:*');
    await cacheDelPattern('totals:*');
    
    const io = req.app.get('io');
    if (io && node.zoneId) io.to('zone:' + node.zoneId).emit('node:created', node);
    apiResponse(res, { data: node, status: 201 });
  } catch (error) {
    handleError(res, error);
  }
});

router.put('/:id', requireRole('ADMIN'), async (req, res) => {
  try {
    const actorId = getActorId(req);
    const node = await nodeService.updateNode(req.params.id, req.body, actorId);
    
    // Invalidate caches
    await cacheDelPattern('nodes:*');
    await cacheDelPattern('totals:*');
    
    const io = req.app.get('io');
    if (io && node.zoneId) io.to('zone:' + node.zoneId).emit('node:updated', node);
    apiResponse(res, { data: node });
  } catch (error) {
    handleError(res, error);
  }
});

router.delete('/:id', requireRole('ADMIN'), async (req, res) => {
  try {
    const actorId = getActorId(req);
    const result = await nodeService.softDeleteNode(req.params.id, actorId);
    
    // Invalidate caches
    await cacheDelPattern('nodes:*');
    await cacheDelPattern('edges:*');
    await cacheDelPattern('totals:*');
    
    const io = req.app.get('io');
    if (io) {
      const payload = { id: Number(req.params.id) };
      if (result.zoneId) io.to('zone:' + result.zoneId).emit('node:deleted', payload);
      else io.emit('node:deleted', payload);
    }
    apiResponse(res, { data: result });
  } catch (error) {
    handleError(res, error);
  }
});

router.put('/:id/lock', requireRole('ADMIN'), async (req, res) => {
  try {
    const actorId = getActorId(req);
    const { locked, reason } = req.body;
    if (locked === undefined) throw new ValidationError('locked field is required');
    const node = await nodeService.lockNode(req.params.id, Boolean(locked), reason, actorId);
    const io = req.app.get('io');
    if (io && node.zoneId) io.to('zone:' + node.zoneId).emit('node:locked', { id: Number(req.params.id), locked: Boolean(locked), reason });
    apiResponse(res, { data: node });
  } catch (error) {
    handleError(res, error);
  }
});

router.put('/:id/position', requireRole('ADMIN'), async (req, res) => {
  try {
    const actorId = getActorId(req);
    const { posX, posY } = req.body;
    if (posX === undefined || posY === undefined) throw new ValidationError('posX & posY required');
    const node = await nodeService.updatePosition(req.params.id, posX, posY, actorId);
    const io = req.app.get('io');
    if (io) io.emit('node:position', node);
    apiResponse(res, { data: node });
  } catch (error) {
    handleError(res, error);
  }
});

router.put('/positions/batch', requireRole('ADMIN'), async (req, res) => {
  try {
    const actorId = getActorId(req);
    const { positions } = req.body;
    const result = await nodeService.updatePositions(positions, actorId);
    const io = req.app.get('io');
    if (io) io.emit('nodes:positions', positions);
    apiResponse(res, { data: result });
  } catch (error) {
    handleError(res, error);
  }
});

router.put('/:id/scada-code', requireRole('ADMIN'), async (req, res) => {
  try {
    const actorId = getActorId(req);
    const { scadaCode } = req.body;
    const node = await nodeService.updateScadaCode(req.params.id, scadaCode, actorId);
    apiResponse(res, { data: node });
  } catch (error) {
    handleError(res, error);
  }
});

router.post('/refresh-offline', requireRole('ADMIN'), async (req, res) => {
  try {
    const actorId = getActorId(req);
    const result = await nodeService.refreshOfflineNodes(actorId);
    const io = req.app.get('io');
    if (io) io.emit('nodes:refreshed', { count: result.count });
    apiResponse(res, { data: result });
  } catch (error) {
    handleError(res, error);
  }
});

router.post('/:id/refresh', requireRole('ADMIN'), async (req, res) => {
  try {
    const actorId = getActorId(req);
    const node = await nodeService.refreshNode(req.params.id, actorId);
    const io = req.app.get('io');
    if (io && node.zoneId) io.to('zone:' + node.zoneId).emit('node:refreshed', { id: node.id, pumpStatus: 'ON' });
    apiResponse(res, { data: node });
  } catch (error) {
    handleError(res, error);
  }
});

module.exports = router;