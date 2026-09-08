const prisma = require('../lib/prisma');
const { safeFloat } = require('../utils/formatters');
const { ValidationError } = require('../utils/errors');

async function updatePositions(positions) {
  if (!Array.isArray(positions)) throw new ValidationError('positions must be an array');

  const updates = positions.map(async ({ id, posX, posY }) => {
    return prisma.node.update({
      where: { id: Number(id) },
      data: { posX: safeFloat(posX) || 0, posY: safeFloat(posY) || 0 },
    });
  });

  await Promise.allSettled(updates);
  return { message: 'Positions updated', count: positions.length };
}

module.exports = { updatePositions };
