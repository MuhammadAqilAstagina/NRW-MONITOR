const express = require('express');
const router = express.Router();
const { apiResponse } = require('../utils/formatters');
const { edge: edgeService } = require('../services');
const { requireRole, getActorId } = require('../middleware/auth');
const { handleError } = require('../middleware/errorHandler');
const { cacheGet, cacheSet, cacheDelPattern, CACHE_TTL, CACHE_KEYS } = require('../lib/redis');

router.get('/', async (req, res) => {
  try {
    const { zoneId } = req.query;
    const cacheKey = CACHE_KEYS.EDGES(zoneId);
    
    // Try cache first
    const cached = await cacheGet(cacheKey);
    if (cached) {
      return apiResponse(res, { data: cached });
    }
    
    // Cache miss - fetch from DB
    const edges = await edgeService.getEdges(zoneId);
    
    // Store in cache
    await cacheSet(cacheKey, edges, CACHE_TTL.EDGES);
    
    apiResponse(res, { data: edges });
  } catch (error) {
    handleError(res, error);
  }
});

router.post('/', requireRole('ADMIN'), async (req, res) => {
  try {
    const actorId = getActorId(req);
    const edge = await edgeService.createEdge(req.body, actorId);
    
    // Invalidate caches
    await cacheDelPattern('edges:*');
    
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
    
    // Invalidate caches
    await cacheDelPattern('edges:*');
    
    const io = req.app.get('io');
    if (io) io.emit('edge:updated', edge);
    apiResponse(res, { data: edge });
  } catch (error) {
    handleError(res, error);
  }
});

router.post('/bulk-create', requireRole('ADMIN'), async (req, res) => {
  try {
    const actorId = getActorId(req);
    const { edges } = req.body;
    if (!Array.isArray(edges) || edges.length === 0) {
      return res.status(400).json({ success: false, error: 'edges array required' });
    }

    const result = await edgeService.bulkCreateEdges(edges, actorId);

    await cacheDelPattern('edges:*');
    await cacheDelPattern('totals:*');

    const io = req.app.get('io');
    if (io && result.created > 0) io.emit('edge:created', {});

    apiResponse(res, { data: result, status: 201 });
  } catch (error) {
    handleError(res, error);
  }
});

router.get('/suggest-topology', requireRole('ADMIN'), async (req, res) => {
  try {
    const { zoneId } = req.query;
    const result = await edgeService.suggestTopology(zoneId);
    apiResponse(res, { data: result });
  } catch (error) {
    handleError(res, error);
  }
});

router.delete('/:id', requireRole('ADMIN'), async (req, res) => {
  try {
    const actorId = getActorId(req);
    const result = await edgeService.deleteEdge(req.params.id, actorId);
    
    // Invalidate caches
    await cacheDelPattern('edges:*');
    await cacheDelPattern('totals:*');
    
    const io = req.app.get('io');
    if (io) io.emit('edge:deleted', { id: Number(req.params.id) });
    apiResponse(res, { data: result });
  } catch (error) {
    handleError(res, error);
  }
});

module.exports = router;
