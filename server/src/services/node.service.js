const { node: nodeRepository, zone: zoneRepository, edge: edgeRepository, reading: readingRepository } = require('../repositories');
const { audit: auditRepository } = require('../repositories');
const prisma = require('../lib/prisma');
const { AppError, NotFoundError, ValidationError, ConflictError } = require('../utils/errors');

function parseFloatOrNull(val) {
  if (val === undefined || val === '' || val === null) return null;
  const parsed = Number.parseFloat(val);
  return Number.isNaN(parsed) ? null : parsed;
}

function parseIntOrNull(val) {
  if (val === undefined || val === '' || val === null) return null;
  const parsed = Number.parseInt(val, 10);
  return Number.isNaN(parsed) ? null : parsed;
}

async function getNodes(zoneId = null, options = {}) {
  const where = zoneId ? { zoneId: Number(zoneId) } : {};
  return nodeRepository.findAllWithRelations({ where, ...options });
}

async function getNodeById(id) {
  const node = await nodeRepository.findByIdWithRelations(id);
  if (!node) throw new NotFoundError('Node', id);
  return node;
}

async function createNode(data, actorId) {
  const { nodeId, name, typeId, meterTypeId, meterTypeValue, zoneId, location, description, sr, flowMeter, scadaCode, posX, posY, dataMode } = data;

  if (!nodeId || !name) throw new ValidationError('nodeId & name required');
  if (!typeId) throw new ValidationError('typeId required');
  if (dataMode && !['AUTO', 'HYBRID', 'MANUAL'].includes(dataMode)) throw new ValidationError('dataMode must be AUTO, HYBRID, or MANUAL');

  const existingNodeId = await nodeRepository.findByNodeId(nodeId);
  if (existingNodeId) throw new ConflictError('Node ID already exists');

  if (zoneId) {
    const zone = await zoneRepository.findById(zoneId);
    if (!zone) throw new NotFoundError('Zone', zoneId);
  }

  if (meterTypeId) {
    const meterType = await prisma.meterType.findUnique({ where: { id: Number(meterTypeId) } });
    if (!meterType) throw new NotFoundError('MeterType', meterTypeId);
  }

  const node = await prisma.$transaction(async (tx) => {
    const created = await tx.node.create({
      data: {
        nodeId,
        name,
        typeId: Number(typeId),
        meterTypeId: meterTypeId ? Number(meterTypeId) : null,
        meterTypeValue: parseFloatOrNull(meterTypeValue),
        zoneId: zoneId ? Number(zoneId) : null,
        location: location || null,
        description: description || null,
        sr: parseFloatOrNull(sr),
        flowMeter: parseFloatOrNull(flowMeter),
        scadaCode: scadaCode || null,
        posX: parseFloatOrNull(posX) || 0,
        posY: parseFloatOrNull(posY) || 0,
        dataMode: dataMode || 'AUTO',
      },
      include: { type: true, meterType: true, zone: true },
    });

    const now = new Date();
    await tx.reading.create({
      data: {
        nodeId: created.id,
        periodStart: now,
        periodEnd: now,
        produksi: 0,
        distribusi: 0,
        billed: 0,
      },
    });

    return created;
  });

  await auditRepository.log({
    entityType: 'Node',
    entityId: String(node.id),
    action: 'CREATE',
    newData: { nodeId, name, typeId, zoneId },
    actorId: String(actorId || 'SYSTEM'),
  });

  return node;
}

function buildNodeUpdateData(data) {
  const { nodeId, name, typeId, meterTypeId, meterTypeValue, zoneId, location, description, sr, flowMeter, scadaCode, dataMode } = data;
  const updateData = {};
  if (nodeId !== undefined) updateData.nodeId = nodeId;
  if (name !== undefined) updateData.name = name;
  if (typeId !== undefined) updateData.typeId = Number(typeId);
  if (meterTypeId !== undefined) updateData.meterTypeId = meterTypeId ? Number(meterTypeId) : null;
  if (meterTypeValue !== undefined) updateData.meterTypeValue = parseFloatOrNull(meterTypeValue);
  if (zoneId !== undefined) updateData.zoneId = zoneId ? Number(zoneId) : null;
  if (location !== undefined) updateData.location = location;
  if (description !== undefined) updateData.description = description;
  if (sr !== undefined) updateData.sr = parseFloatOrNull(sr);
  if (flowMeter !== undefined) updateData.flowMeter = parseFloatOrNull(flowMeter);
  if (scadaCode !== undefined) updateData.scadaCode = scadaCode || null;
  if (dataMode !== undefined) updateData.dataMode = dataMode;
  return updateData;
}

async function updateNode(id, data, actorId) {
  const existing = await nodeRepository.findById(id);
  if (!existing) throw new NotFoundError('Node', id);

  const { nodeId, dataMode } = data;

  if (nodeId !== undefined) {
    if (!nodeId) throw new ValidationError('nodeId cannot be empty');
    const existingNodeId = await nodeRepository.findByNodeId(nodeId);
    if (existingNodeId && existingNodeId.id !== Number(id)) {
      throw new ConflictError('Node ID already exists');
    }
  }
  if (dataMode !== undefined && !['AUTO', 'HYBRID', 'MANUAL'].includes(dataMode)) {
    throw new ValidationError('dataMode must be AUTO, HYBRID, or MANUAL');
  }

  const updateData = buildNodeUpdateData(data);

  const node = await nodeRepository.update(id, updateData, {
    include: { type: true, meterType: true, zone: true },
  });

  await auditRepository.log({
    entityType: 'Node',
    entityId: String(id),
    action: 'UPDATE',
    oldData: { nodeId: existing.nodeId, name: existing.name },
    newData: updateData,
    actorId: String(actorId || 'SYSTEM'),
  });

  return node;
}

async function softDeleteNode(id, actorId) {
  const existing = await nodeRepository.findById(id);
  if (!existing) throw new NotFoundError('Node', id);

  await nodeRepository.transaction(async (tx) => {
    await tx.reading.deleteMany({ where: { nodeId: Number(id) } });
    await tx.telemetryLog.deleteMany({ where: { nodeId: Number(id) } });
    await tx.edge.updateMany({ where: { OR: [{ fromNodeId: Number(id) }, { toNodeId: Number(id) }] }, data: { deletedAt: new Date() } });
    await tx.node.update({ where: { id: Number(id) }, data: { deletedAt: new Date() } });
  });

  await auditRepository.log({
    entityType: 'Node',
    entityId: String(id),
    action: 'SOFT_DELETE',
    oldData: { nodeId: existing.nodeId, name: existing.name },
    actorId: String(actorId || 'SYSTEM'),
  });

  return { message: 'Node soft deleted', zoneId: existing.zoneId };
}

async function lockNode(id, locked, reason, actorId) {
  const node = await nodeRepository.findById(id);
  if (!node) throw new NotFoundError('Node', id);

  const updated = await nodeRepository.updateLockStatus(id, locked, reason, actorId);

  await auditRepository.log({
    entityType: 'Node',
    entityId: String(id),
    action: locked ? 'LOCK' : 'UNLOCK',
    oldData: { is_locked: node.is_locked },
    newData: { is_locked: locked, reason },
    actorId: String(actorId || 'SYSTEM'),
  });

  return updated;
}

async function updatePosition(id, posX, posY, actorId) {
  const node = await nodeRepository.findById(id);
  if (!node) throw new NotFoundError('Node', id);

  const updated = await nodeRepository.updatePosition(id, posX, posY);

  await auditRepository.log({
    entityType: 'Node',
    entityId: String(id),
    action: 'POSITION_UPDATE',
    oldData: { posX: node.posX, posY: node.posY },
    newData: { posX: Number(posX), posY: Number(posY) },
    actorId: String(actorId || 'SYSTEM'),
  });

  return updated;
}

async function updatePositions(positions, actorId) {
  if (!Array.isArray(positions) || positions.length === 0) throw new ValidationError('positions array required');

  const validPositions = positions.filter((p) => p.id && p.posX !== undefined && p.posY !== undefined);
  if (validPositions.length === 0) throw new ValidationError('No valid positions provided');

  const updated = await nodeRepository.updatePositions(validPositions);

  await auditRepository.log({
    entityType: 'Node',
    entityId: 'BATCH',
    action: 'POSITION_UPDATE',
    newData: { count: validPositions.length },
    actorId: String(actorId || 'SYSTEM'),
  });

  return updated;
}

async function updateScadaCode(id, scadaCode, actorId) {
  const node = await nodeRepository.findById(id);
  if (!node) throw new NotFoundError('Node', id);

  const updated = await nodeRepository.updateScadaCode(id, scadaCode);

  await auditRepository.log({
    entityType: 'Node',
    entityId: String(id),
    action: 'SCADA_CODE_UPDATE',
    oldData: { scadaCode: node.scadaCode },
    newData: { scadaCode },
    actorId: String(actorId || 'SYSTEM'),
  });

  return updated;
}

async function refreshNode(id, actorId) {
  const node = await nodeRepository.findById(id);
  if (!node) throw new NotFoundError('Node', id);

  const updated = await nodeRepository.updatePumpStatus(id, 'ON');

  await auditRepository.log({
    entityType: 'Node',
    entityId: String(id),
    action: 'REFRESH',
    oldData: { pumpStatus: node.pumpStatus },
    newData: { pumpStatus: 'ON' },
    actorId: String(actorId || 'SYSTEM'),
  });

  return updated;
}

async function refreshOfflineNodes(actorId) {
  const result = await prisma.node.updateMany({
    where: { pumpStatus: { in: ['OFFLINE', 'ERROR'] } },
    data: { pumpStatus: 'ON' },
  });

  if (result.count > 0) {
    await auditRepository.log({
      entityType: 'Node',
      entityId: 'BATCH',
      action: 'REFRESH',
      oldData: { pumpStatus: 'OFFLINE/ERROR' },
      newData: { pumpStatus: 'ON', count: result.count },
      actorId: String(actorId || 'SYSTEM'),
    });
  }

  return { count: result.count };
}

module.exports = {
  getNodes,
  getNodeById,
  createNode,
  updateNode,
  softDeleteNode,
  lockNode,
  updatePosition,
  updatePositions,
  updateScadaCode,
  refreshNode,
  refreshOfflineNodes,
};