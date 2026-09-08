const prisma = require('../lib/prisma');
const { safeFloat } = require('../utils/formatters');
const { NotFoundError, ValidationError } = require('../utils/errors');

async function getAnnotations(zoneId) {
  const where = zoneId ? { zoneId: Number(zoneId) } : {};
  return prisma.annotation.findMany({ where });
}

async function createAnnotation({ zoneId, posX, posY, width, height, color }) {
  return prisma.annotation.create({
    data: {
      zoneId: zoneId ? Number(zoneId) : null,
      posX: safeFloat(posX) || 0,
      posY: safeFloat(posY) || 0,
      width: safeFloat(width) || 200,
      height: safeFloat(height) || 100,
      color: color || '#FFE082',
    },
  });
}

async function updateAnnotation(id, { posX, posY, width, height, color }) {
  id = Number(id);
  const existing = await prisma.annotation.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError('Annotation', id);

  const data = {};
  if (posX !== undefined) data.posX = safeFloat(posX);
  if (posY !== undefined) data.posY = safeFloat(posY);
  if (width !== undefined) data.width = safeFloat(width);
  if (height !== undefined) data.height = safeFloat(height);
  if (color !== undefined) data.color = color;

  return prisma.annotation.update({ where: { id }, data });
}

async function deleteAnnotation(id) {
  id = Number(id);
  const existing = await prisma.annotation.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError('Annotation', id);

  await prisma.annotation.delete({ where: { id } });
  return { message: 'Annotation deleted' };
}

module.exports = { getAnnotations, createAnnotation, updateAnnotation, deleteAnnotation };
