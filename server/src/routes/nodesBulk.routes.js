const express = require('express');
const router = express.Router();
const { apiResponse } = require('../utils/formatters');
const { requireRole } = require('../middleware/auth');
const { node: nodeRepository } = require('../repositories');
const { audit: auditRepository } = require('../repositories');
const prisma = require('../lib/prisma');
const { NotFoundError, ValidationError } = require('../utils/errors');

router.post('/bulk-create', requireRole('ADMIN'), async (req, res) => {
  try {
    const { nodes } = req.body;
    if (!Array.isArray(nodes) || nodes.length === 0) throw new ValidationError('nodes array required');
    if (nodes.length > 100) throw new ValidationError('Maximum 100 nodes per bulk create');

    const created = [];
    for (const data of nodes) {
      if (!data.nodeId || !data.name || !data.typeId) {
        throw new ValidationError(`nodeId, name, typeId required for each node`);
      }
      const existing = await nodeRepository.findByNodeId(data.nodeId);
      if (existing) throw new ValidationError(`Node ID ${data.nodeId} already exists`);
    }

    const result = await prisma.$transaction(async (tx) => {
      for (const data of nodes) {
        const node = await tx.node.create({
          data: {
            nodeId: data.nodeId,
            name: data.name,
            typeId: Number(data.typeId),
            meterTypeId: data.meterTypeId ? Number(data.meterTypeId) : null,
            meterTypeValue: data.meterTypeValue != null ? Number(data.meterTypeValue) : null,
            zoneId: data.zoneId ? Number(data.zoneId) : null,
            location: data.location || null,
            description: data.description || null,
            sr: data.sr != null ? Number(data.sr) : null,
            flowMeter: data.flowMeter != null ? Number(data.flowMeter) : null,
            scadaCode: data.scadaCode || null,
            dataMode: data.dataMode || 'AUTO',
            posX: data.posX != null ? Number(data.posX) : null,
            posY: data.posY != null ? Number(data.posY) : null,
          },
        });
        created.push(node);

        await auditRepository.log({
          entityType: 'Node',
          entityId: String(node.id),
          action: 'CREATE',
          newData: node,
          actorId: req.user?.id || 'SYSTEM',
        });
      }
      return created;
    });

    apiResponse(res, { data: { count: result.length, nodes: result }, status: 201 });
  } catch (error) {
    if (error instanceof ValidationError) return apiResponse(res, { success: false, error: error.message, status: 400 });
    console.error('Bulk create nodes error:', error);
    apiResponse(res, { success: false, error: error.message || 'Internal server error', status: 500 });
  }
});

router.delete('/bulk-delete', requireRole('ADMIN'), async (req, res) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) throw new ValidationError('ids array required');
    if (ids.length > 100) throw new ValidationError('Maximum 100 nodes per bulk delete');

    const result = await prisma.$transaction(async (tx) => {
      let count = 0;
      for (const id of ids) {
        const node = await tx.node.findUnique({ where: { id: Number(id) } });
        if (!node) continue;

        await tx.node.update({
          where: { id: Number(id) },
          data: { deletedAt: new Date() },
        });

        await auditRepository.log({
          entityType: 'Node',
          entityId: String(id),
          action: 'DELETE',
          oldData: node,
          actorId: req.user?.id || 'SYSTEM',
        });
        count++;
      }
      return count;
    });

    apiResponse(res, { data: { deleted: result } });
  } catch (error) {
    if (error instanceof ValidationError) return apiResponse(res, { success: false, error: error.message, status: 400 });
    console.error('Bulk delete nodes error:', error);
    apiResponse(res, { success: false, error: error.message || 'Internal server error', status: 500 });
  }
});

router.put('/bulk-update-zone', requireRole('ADMIN'), async (req, res) => {
  try {
    const { ids, zoneId } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) throw new ValidationError('ids array required');

    const result = await prisma.$transaction(async (tx) => {
      let count = 0;
      for (const id of ids) {
        const node = await tx.node.findUnique({ where: { id: Number(id) } });
        if (!node) continue;

        await tx.node.update({
          where: { id: Number(id) },
          data: { zoneId: zoneId ? Number(zoneId) : null },
        });

        await auditRepository.log({
          entityType: 'Node',
          entityId: String(id),
          action: 'UPDATE',
          oldData: { zoneId: node.zoneId },
          newData: { zoneId: zoneId ? Number(zoneId) : null },
          changedFields: ['zoneId'],
          actorId: req.user?.id || 'SYSTEM',
        });
        count++;
      }
      return count;
    });

    apiResponse(res, { data: { updated: result } });
  } catch (error) {
    if (error instanceof ValidationError) return apiResponse(res, { success: false, error: error.message, status: 400 });
    console.error('Bulk update zone error:', error);
    apiResponse(res, { success: false, error: error.message || 'Internal server error', status: 500 });
  }
});

module.exports = router;
