import { node as nodeRepository, zone as zoneRepository } from "../repositories/index.js";
import prisma from "../lib/prisma.js";
import { NotFoundError, ValidationError, ConflictError } from "../utils/errors.js";
import { safeFloat } from "../utils/formatters.js";

async function getNodes(zoneId = null, options = {}) {
  const where = zoneId ? { zoneId: Number(zoneId) } : {};
  return nodeRepository.findAllWithRelations({ where, ...options });
}

async function getNodeById(id) {
  const node = await nodeRepository.findByIdWithRelations(id);
  if (!node) throw new NotFoundError("Node", id);
  return node;
}

async function createNode(data) {
  const {
    nodeId,
    name,
    typeId,
    meterTypeId,
    meterTypeValue,
    zoneId,
    location,
    description,
    sr,
    maxFlowMeter,
    scadaCode,
    posX,
    posY,
  } = data;
  if (!nodeId || !name) throw new ValidationError("nodeId & name required");
  if (!typeId) throw new ValidationError("typeId required");
  const existingNodeId = await nodeRepository.findByNodeId(nodeId);
  if (existingNodeId) throw new ConflictError("Node ID already exists");
  if (zoneId) {
    const zone = await zoneRepository.findById(zoneId);
    if (!zone) throw new NotFoundError("Zone", zoneId);
  }
  if (meterTypeId) {
    const meterType = await prisma.meterType.findUnique({ where: { id: Number(meterTypeId) } });
    if (!meterType) throw new NotFoundError("MeterType", meterTypeId);
  }
  const node = await prisma.$transaction(async (tx) => {
    const created = await tx.node.create({
      data: {
        nodeId,
        name,
        typeId: Number(typeId),
        meterTypeId: meterTypeId ? Number(meterTypeId) : null,
        meterTypeValue: safeFloat(meterTypeValue),
        zoneId: zoneId ? Number(zoneId) : null,
        location: location || null,
        description: description || null,
        sr: safeFloat(sr),
        maxFlowMeter: safeFloat(maxFlowMeter),
        scadaCode: scadaCode || null,
        posX: safeFloat(posX) || 0,
        posY: safeFloat(posY) || 0,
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
  return node;
}

function buildNodeUpdateData(data) {
  const {
    nodeId,
    name,
    typeId,
    meterTypeId,
    meterTypeValue,
    zoneId,
    location,
    description,
    sr,
    maxFlowMeter,
    scadaCode,
    currentFlowRate,
    currentPressure,
  } = data;
  const updateData = {};
  if (nodeId !== undefined) updateData.nodeId = nodeId;
  if (name !== undefined) updateData.name = name;
  if (typeId !== undefined) updateData.typeId = Number(typeId);
  if (meterTypeId !== undefined) updateData.meterTypeId = meterTypeId ? Number(meterTypeId) : null;
  if (meterTypeValue !== undefined) updateData.meterTypeValue = safeFloat(meterTypeValue);
  if (zoneId !== undefined) updateData.zoneId = zoneId ? Number(zoneId) : null;
  if (location !== undefined) updateData.location = location;
  if (description !== undefined) updateData.description = description;
  if (sr !== undefined) updateData.sr = safeFloat(sr);
  if (maxFlowMeter !== undefined) updateData.maxFlowMeter = safeFloat(maxFlowMeter);
  if (scadaCode !== undefined) updateData.scadaCode = scadaCode || null;
  if (currentFlowRate !== undefined) updateData.currentFlowRate = safeFloat(currentFlowRate);
  if (currentPressure !== undefined) updateData.currentPressure = safeFloat(currentPressure);
  return updateData;
}

async function updateNode(id, data) {
  const existing = await nodeRepository.findById(id);
  if (!existing) throw new NotFoundError("Node", id);
  const { nodeId } = data;
  if (nodeId !== undefined) {
    if (!nodeId) throw new ValidationError("nodeId cannot be empty");
    const existingNodeId = await nodeRepository.findByNodeId(nodeId);
    if (existingNodeId && existingNodeId.id !== Number(id)) {
      throw new ConflictError("Node ID already exists");
    }
  }
  const updateData = buildNodeUpdateData(data);
  const node = await nodeRepository.update(id, updateData, {
    include: { type: true, meterType: true, zone: true },
  });
  return node;
}

async function softDeleteNode(id) {
  const existing = await nodeRepository.findById(id);
  if (!existing) throw new NotFoundError("Node", id);
  await nodeRepository.transaction(async (tx) => {
    await tx.reading.deleteMany({ where: { nodeId: Number(id) } });
    await tx.edge.updateMany({
      where: { OR: [{ fromNodeId: Number(id) }, { toNodeId: Number(id) }] },
      data: { deletedAt: new Date() },
    });
    await tx.node.update({ where: { id: Number(id) }, data: { deletedAt: new Date() } });
  });
  return { message: "Node soft deleted", zoneId: existing.zoneId };
}

async function hardDeleteNode(id) {
  id = Number(id);
  const existing = await prisma.node.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError("Node", id);
  if (!existing.deletedAt) throw new ValidationError("Node must be soft-deleted first");
  await prisma.$transaction(async (tx) => {
    await tx.reading.deleteMany({ where: { nodeId: id } });
    await tx.edge.deleteMany({
      where: { OR: [{ fromNodeId: id }, { toNodeId: id }], deletedAt: { not: null } },
    });
    await tx.node.delete({ where: { id } });
  });
  return { message: "Node permanently deleted", zoneId: existing.zoneId };
}

async function hardDeleteAllSoftDeleted() {
  const ids = (
    await prisma.node.findMany({ where: { deletedAt: { not: null } }, select: { id: true } })
  ).map((n) => n.id);
  if (ids.length === 0) return { deleted: 0 };
  await prisma.$transaction(async (tx) => {
    await tx.reading.deleteMany({ where: { nodeId: { in: ids } } });
    await tx.edge.deleteMany({
      where: {
        OR: [{ fromNodeId: { in: ids } }, { toNodeId: { in: ids } }],
        deletedAt: { not: null },
      },
    });
    await tx.node.deleteMany({ where: { id: { in: ids } } });
  });
  return { deleted: ids.length };
}

async function updatePosition(id, posX, posY) {
  const node = await nodeRepository.findById(id);
  if (!node) throw new NotFoundError("Node", id);
  return nodeRepository.updatePosition(id, posX, posY);
}

async function updatePositions(positions) {
  if (!Array.isArray(positions) || positions.length === 0)
    throw new ValidationError("positions array required");
  const validPositions = positions.filter(
    (p) => p.id && p.posX !== undefined && p.posY !== undefined
  );
  if (validPositions.length === 0) throw new ValidationError("No valid positions provided");
  return nodeRepository.updatePositions(validPositions);
}

async function updateScadaCode(id, scadaCode) {
  const node = await nodeRepository.findById(id);
  if (!node) throw new NotFoundError("Node", id);
  return nodeRepository.updateScadaCode(id, scadaCode);
}

async function setNodeStatus(id, status) {
  const node = await nodeRepository.findById(id);
  if (!node) throw new NotFoundError("Node", id);
  const VALID_STATUSES = ["ONLINE", "OFFLINE", "ERROR", "LOCKED"];
  if (!VALID_STATUSES.includes(status))
    throw new ValidationError(`Status must be one of: ${VALID_STATUSES.join(", ")}`);
  const updateData = { status, lastDataAt: new Date() };
  return nodeRepository.update(id, updateData, {
    include: { type: true, meterType: true, zone: true },
  });
}

async function lockNode(id) {
  const node = await nodeRepository.findById(id);
  if (!node) throw new NotFoundError("Node", id);
  return nodeRepository.update(
    id,
    { isLocked: !node.isLocked },
    { include: { type: true, meterType: true, zone: true } }
  );
}

export {
  getNodes,
  getNodeById,
  createNode,
  updateNode,
  softDeleteNode,
  hardDeleteNode,
  hardDeleteAllSoftDeleted,
  updatePosition,
  updatePositions,
  updateScadaCode,
  setNodeStatus,
  lockNode,
};
