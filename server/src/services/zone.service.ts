import { zone as zoneRepository } from "../repositories/index.ts";
import prisma from "../lib/prisma.ts";
import { NotFoundError, ValidationError, ConflictError } from "../utils/errors.ts";
import type { ActorId } from "../types/index.ts";

interface ZonePayload {
  name?: string;
  code?: string;
  description?: string | null;
  targetNRW?: number | string;
}

async function getZones() {
  return zoneRepository.findAllWithConfig();
}

async function getZoneById(id: number | string) {
  const zone = await zoneRepository.findByIdWithConfig(id);
  if (!zone) throw new NotFoundError("Zone", id);
  return zone;
}

async function createZone({ name, code, description, targetNRW }: ZonePayload, _actorId?: ActorId) {
  if (!name) throw new ValidationError("name required");
  if (!code) throw new ValidationError("code required");
  const existing = await zoneRepository.findByCode(code);
  if (existing) throw new ConflictError("Zone code already exists");
  return zoneRepository.create({
    name,
    code: code.toUpperCase(),
    description: description || null,
    targetNRW: targetNRW ?? 25.0,
  });
}

async function updateZone(id: number | string, fields: ZonePayload, _actorId?: ActorId) {
  id = Number(id);
  const existing = await zoneRepository.findById(id);
  if (!existing) throw new NotFoundError("Zone", id);
  const { name, code, description, targetNRW } = fields;
  const data: Record<string, unknown> = {};
  if (name !== undefined) data.name = name;
  if (code !== undefined) {
    const existingCode = await zoneRepository.findByCode(code);
    if (existingCode && existingCode.id !== id) throw new ConflictError("Zone code already exists");
    data.code = code.toUpperCase();
  }
  if (description !== undefined) data.description = description;
  if (targetNRW !== undefined) data.targetNRW = Number(targetNRW);
  return zoneRepository.update(id, data);
}

async function deleteZone(id: number | string, _actorId?: ActorId) {
  id = Number(id);
  const existing = await zoneRepository.findById(id);
  if (!existing) throw new NotFoundError("Zone", id);
  const nodesCount = await prisma.node.count({ where: { zoneId: id, deletedAt: null } });
  if (nodesCount > 0)
    throw new ConflictError(
      `Cannot delete: ${nodesCount} nodes still assigned to this zone. Move them first.`
    );
  await zoneRepository.softDelete(id);
  return { message: "Zone soft deleted" };
}

export { getZones, getZoneById, createZone, updateZone, deleteZone };
