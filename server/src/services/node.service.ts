import type { Node as NodeModel } from "@prisma/client";
import { node as nodeRepository, zone as zoneRepository } from "../repositories/index.ts";
import prisma from "../lib/prisma.ts";
import { NotFoundError, ValidationError, ConflictError } from "../utils/errors.ts";
import { safeFloat } from "../utils/formatters.ts";
import type { ActorId } from "../types/index.ts";

interface GetNodesOptions {
  where?: Record<string, unknown>;
  include?: Record<string, unknown>;
}

interface NodePayload {
  nodeId?: string;
  name?: string;
  typeId?: number | string;
  meterTypeId?: number | string | null;
  meterTypeValue?: unknown;
  zoneId?: number | string | null;
  location?: string | null;
  description?: string | null;
  sr?: unknown;
  scadaCode?: string | null;
  posX?: unknown;
  posY?: unknown;
  lps?: unknown;
  currentPressure?: unknown;
}

interface PositionInput {
  id: number | string;
  posX?: number | string;
  posY?: number | string;
}

function validateScadaCode(value: string | null | undefined): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  if (!/^\d+$/.test(value)) throw new ValidationError("scadaCode must be a single integer");
  return value;
}

async function getNodes(zoneId: string | number | null = null, options: GetNodesOptions = {}) {
  const where: Record<string, unknown> = zoneId ? { zoneId: Number(zoneId) } : {};
  return nodeRepository.findAllWithRelations({ where, ...options });
}

async function getNodeById(id: number | string) {
  const node = await nodeRepository.findByIdWithRelations(id);
  if (!node) throw new NotFoundError("Node", id);
  return node;
}

async function createNode(data: NodePayload, _actorId?: ActorId) {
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
    scadaCode,
    posX,
    posY,
  } = data;
  if (!nodeId || !name) throw new ValidationError("nodeId & name required");
  if (!typeId) throw new ValidationError("typeId required");
  const normalizedScadaCode = validateScadaCode(scadaCode);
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
         scadaCode: normalizedScadaCode ?? null,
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

function buildNodeUpdateData(data: NodePayload) {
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
    scadaCode,
    lps,
    currentPressure,
  } = data;
  const updateData: Record<string, unknown> = {};
  if (nodeId !== undefined) updateData.nodeId = nodeId;
  if (name !== undefined) updateData.name = name;
  if (typeId !== undefined) updateData.typeId = Number(typeId);
  if (meterTypeId !== undefined) updateData.meterTypeId = meterTypeId ? Number(meterTypeId) : null;
  if (meterTypeValue !== undefined) updateData.meterTypeValue = safeFloat(meterTypeValue);
  if (zoneId !== undefined) updateData.zoneId = zoneId ? Number(zoneId) : null;
  if (location !== undefined) updateData.location = location;
  if (description !== undefined) updateData.description = description;
  if (sr !== undefined) updateData.sr = safeFloat(sr);
  if (scadaCode !== undefined) updateData.scadaCode = validateScadaCode(scadaCode);
  if (lps !== undefined) updateData.lps = safeFloat(lps);
  if (currentPressure !== undefined) updateData.currentPressure = safeFloat(currentPressure);
  return updateData;
}

async function updateNode(id: number | string, data: NodePayload, _actorId?: ActorId) {
  const existing = await nodeRepository.findById(id);
  if (!existing) throw new NotFoundError("Node", id);
  const { nodeId } = data;
  if (nodeId !== undefined) {
    if (!nodeId) throw new ValidationError("nodeId cannot be empty");
    const existingNodeId = await nodeRepository.findByNodeId<{ id: number }>(nodeId);
    if (existingNodeId && existingNodeId.id !== Number(id)) {
      throw new ConflictError("Node ID already exists");
    }
  }
  const updateData = buildNodeUpdateData(data);
  const node = await nodeRepository.update<NodeModel>(id, updateData, {
    include: { type: true, meterType: true, zone: true },
  });
  return node;
}

async function softDeleteNode(id: number | string, _actorId?: ActorId) {
  const existing = await nodeRepository.findById<{ zoneId: number | null }>(id);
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

async function hardDeleteNode(id: number | string) {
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

async function updatePosition(
  id: number | string,
  posX: number | string,
  posY: number | string,
  _actorId?: ActorId
) {
  const node = await nodeRepository.findById(id);
  if (!node) throw new NotFoundError("Node", id);
  return nodeRepository.updatePosition(id, posX, posY);
}

async function updatePositions(positions: PositionInput[], _actorId?: ActorId) {
  if (!Array.isArray(positions) || positions.length === 0)
    throw new ValidationError("positions array required");
  const validPositions = positions
    .filter(
      (p): p is { id: number | string; posX: number | string; posY: number | string } =>
        !!p.id && p.posX !== undefined && p.posY !== undefined
    )
    .map((p) => ({ id: Number(p.id), posX: Number(p.posX), posY: Number(p.posY) }));
  if (validPositions.length === 0) throw new ValidationError("No valid positions provided");
  return nodeRepository.updatePositions(validPositions);
}

async function updateScadaCode(id: number | string, scadaCode: string | null, _actorId?: ActorId) {
  const node = await nodeRepository.findById(id);
  if (!node) throw new NotFoundError("Node", id);
  return nodeRepository.updateScadaCode(id, validateScadaCode(scadaCode) ?? null);
}

async function setNodeStatus(id: number | string, status: string) {
  const node = await nodeRepository.findById(id);
  if (!node) throw new NotFoundError("Node", id);
  const VALID_STATUSES = ["ONLINE", "OFFLINE", "ERROR", "LOCKED"];
  if (!VALID_STATUSES.includes(status))
    throw new ValidationError(`Status must be one of: ${VALID_STATUSES.join(", ")}`);
  const updateData = { status, lastDataAt: new Date() };
  return nodeRepository.update<NodeModel>(id, updateData, {
    include: { type: true, meterType: true, zone: true },
  });
}

async function lockNode(id: number | string) {
  const node = await nodeRepository.findById<NodeModel>(id);
  if (!node) throw new NotFoundError("Node", id);
  return nodeRepository.update<NodeModel>(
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
