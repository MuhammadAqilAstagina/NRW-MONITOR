const prisma = require('../lib/prisma');
const { NotFoundError, ValidationError, ConflictError } = require('../utils/errors');

async function getMeterTypes() {
  return prisma.meterType.findMany({ include: { _count: { select: { nodes: true } } } });
}

async function getMeterTypeById(id) {
  const meterType = await prisma.meterType.findUnique({
    where: { id: Number(id) },
    include: { _count: { select: { nodes: true } } },
  });
  if (!meterType) throw new NotFoundError('MeterType', id);
  return meterType;
}

async function createMeterType({ code, name, icon, category, description }) {
  if (!code || !name) throw new ValidationError('code & name required');

  const existing = await prisma.meterType.findFirst({ where: { OR: [{ code }, { name }] } });
  if (existing) throw new ConflictError('Code or Name already exists');

  return prisma.meterType.create({
    data: { code, name, icon: icon || '\uD83D\uDCCA', category: category || null, description: description || null },
    include: { _count: { select: { nodes: true } } },
  });
}

async function updateMeterType(id, { code, name, icon, category, description }) {
  id = Number(id);
  const existing = await prisma.meterType.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError('MeterType', id);

  const data = {};
  if (code !== undefined) data.code = code;
  if (name !== undefined) data.name = name;
  if (icon !== undefined) data.icon = icon;
  if (category !== undefined) data.category = category;
  if (description !== undefined) data.description = description;

  return prisma.meterType.update({ where: { id }, data });
}

async function deleteMeterType(id) {
  id = Number(id);
  const existing = await prisma.meterType.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError('MeterType', id);

  const inUse = await prisma.node.findFirst({ where: { meterTypeId: id } });
  if (inUse) throw new ConflictError('MeterType is still used by nodes');

  await prisma.meterType.delete({ where: { id } });
  return { message: 'MeterType deleted' };
}

module.exports = { getMeterTypes, getMeterTypeById, createMeterType, updateMeterType, deleteMeterType };
