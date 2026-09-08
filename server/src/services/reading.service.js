const { reading: readingRepository, node: nodeRepository } = require('../repositories');
const { audit: auditRepository } = require('../repositories');
const { NotFoundError } = require('../utils/errors');

async function getReadingByNodeId(nodeId) {
  const reading = await readingRepository.findByNodeId(nodeId);
  if (!reading) throw new NotFoundError('Reading', nodeId);
  return reading;
}

async function upsertReading(nodeId, data, actorId) {
  const { produksi, distribusi, billed, debitAir, pemakaian } = data;
  const nrw = (produksi || 0) - (pemakaian || 0);

  const reading = await readingRepository.upsertReading(nodeId, {
    produksi,
    distribusi,
    billed,
    debitAir,
    pemakaian,
    nrw,
  });

  await auditRepository.log({
    entityType: 'Reading',
    entityId: String(nodeId),
    action: 'UPSERT',
    newData: { produksi, distribusi, billed, debitAir, pemakaian },
    actorId: String(actorId || 'SYSTEM'),
  });

  return reading;
}

async function getReadingNodeId(nodeId) {
  const node = await nodeRepository.findById(nodeId);
  return node?.zoneId || null;
}

module.exports = {
  getReadingByNodeId,
  upsertReading,
  getReadingNodeId,
};
