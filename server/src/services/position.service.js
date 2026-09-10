const prisma = require('../lib/prisma');
const { safeFloat } = require('../utils/formatters');
const { ValidationError } = require('../utils/errors');

async function updatePositions(positions) {
  if (!Array.isArray(positions)) throw new ValidationError('positions must be an array');

  const results = await Promise.allSettled(
    positions.map(({ id, posX, posY }) =>
      prisma.node.update({
        where: { id: Number(id) },
        data: { posX: safeFloat(posX) || 0, posY: safeFloat(posY) || 0 },
      })
    )
  );

  const failed = results.filter((r) => r.status === 'rejected');
  if (failed.length > 0) {
    console.error('Position update errors:', failed.map((r) => r.reason?.message));
  }

  return { message: 'Positions updated', count: positions.length, failed: failed.length };
}

module.exports = { updatePositions };
