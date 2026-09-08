const { nrwCalculation: nrwRepository, node: nodeRepository, zone: zoneRepository } = require('../repositories');
const { NotFoundError, ValidationError } = require('../utils/errors');

async function computeAndStoreNrw(zoneId, periodStart, periodEnd, actorId = 'SYSTEM') {
  const where = { deletedAt: null, isActive: true };
  if (zoneId) where.zoneId = Number(zoneId);

  const nodes = await nodeRepository.findMany({
    where,
    include: {
      reading: { select: { produksi: true, distribusi: true, billed: true, pemakaian: true } },
      type: { select: { name: true } },
    },
  });

  let totalProduksi = 0;
  let totalDistribusi = 0;
  let totalBilled = 0;
  let totalPemakaian = 0;
  let totalSR = 0;

  for (const node of nodes) {
    if (!node.reading) continue;
    totalProduksi += node.reading.produksi || 0;
    totalDistribusi += node.reading.distribusi || 0;
    totalBilled += node.reading.billed || 0;
    totalPemakaian += node.reading.pemakaian || 0;
    totalSR += node.sr || 0;
  }

  const totalNRW = totalProduksi - totalPemakaian;
  const totalNRWPercent = totalProduksi > 0 ? (totalNRW / totalProduksi) * 100 : 0;
  const physicalLoss = totalProduksi - totalDistribusi;
  const commercialLoss = totalDistribusi - totalPemakaian;
  const pemakaianPerSR = totalSR > 0 ? totalPemakaian / totalSR : 0;

  let rasioVsTarget = null;
  let targetNRW = null;
  if (zoneId) {
    const zone = await zoneRepository.findByIdWithConfig(Number(zoneId));
    if (zone?.dmaConfig) {
      targetNRW = zone.dmaConfig.targetNRW;
      rasioVsTarget = targetNRW > 0 ? totalNRWPercent / targetNRW : null;
    }
  }

  const calc = await nrwRepository.upsert({
    zoneId: zoneId ? Number(zoneId) : null,
    periodStart: new Date(periodStart),
    periodEnd: new Date(periodEnd),
    totalProduksi,
    totalDistribusi,
    totalBilled,
    totalPemakaian,
    totalNRW,
    totalNRWPercent,
    physicalLoss,
    commercialLoss,
    totalSR,
    pemakaianPerSR,
    rasioVsTarget,
    calculationMethod: 'STANDARD',
    computedBy: String(actorId),
  });

  return calc;
}

async function getHistory(zoneId) {
  const where = {};
  if (zoneId) where.zoneId = Number(zoneId);
  return nrwRepository.findMany({
    where,
    orderBy: { periodStart: 'desc' },
    take: 50,
  });
}

module.exports = { computeAndStoreNrw, getHistory };
