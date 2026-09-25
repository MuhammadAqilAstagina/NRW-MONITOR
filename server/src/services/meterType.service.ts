import { meterType as meterTypeRepository, node as nodeRepository } from "../repositories/index.ts";
import { NotFoundError, ValidationError, ConflictError } from "../utils/errors.ts";

interface MeterTypePayload {
  code?: string;
  name?: string;
  icon?: string;
  category?: string | null;
  description?: string | null;
}

async function getMeterTypes() {
  return meterTypeRepository.findMany({
    include: { _count: { select: { nodes: { where: { deletedAt: null } } } } },
  });
}

async function getMeterTypeById(id: number | string) {
  const meterType = await meterTypeRepository.findById(id, {
    include: { _count: { select: { nodes: { where: { deletedAt: null } } } } },
  });
  if (!meterType) throw new NotFoundError("MeterType", id);
  return meterType;
}

async function createMeterType({ code, name, icon, category, description }: MeterTypePayload) {
  if (!code || !name) throw new ValidationError("code & name required");
  const existing = await meterTypeRepository.findFirst({ where: { OR: [{ code }, { name }] } });
  if (existing) throw new ConflictError("Code or Name already exists");
  return meterTypeRepository.create({
    data: {
      code,
      name,
      icon: icon || "📊",
      category: category || null,
      description: description || null,
    },
    include: { _count: { select: { nodes: { where: { deletedAt: null } } } } },
  });
}

async function updateMeterType(id: number | string, fields: MeterTypePayload) {
  id = Number(id);
  const existing = await meterTypeRepository.findById(id);
  if (!existing) throw new NotFoundError("MeterType", id);
  const { code, name, icon, category, description } = fields;
  const data: Record<string, unknown> = {};
  if (code !== undefined) data.code = code;
  if (name !== undefined) data.name = name;
  if (icon !== undefined) data.icon = icon;
  if (category !== undefined) data.category = category;
  if (description !== undefined) data.description = description;
  return meterTypeRepository.update(id, data);
}

async function deleteMeterType(id: number | string) {
  id = Number(id);
  const existing = await meterTypeRepository.findById(id);
  if (!existing) throw new NotFoundError("MeterType", id);
  const inUse = await nodeRepository.findFirst({ where: { meterTypeId: id } });
  if (inUse) throw new ConflictError("MeterType is still used by nodes");
  await meterTypeRepository.softDelete(id);
  return { message: "MeterType deleted" };
}

export { getMeterTypes, getMeterTypeById, createMeterType, updateMeterType, deleteMeterType };
