import {
  nrwCalculation as nrwRepository,
  node as nodeRepository,
  zone as zoneRepository,
} from "../repositories/index.js";

async function computeAndStoreNrw(zoneId, periodStart, periodEnd, actorId = "SYSTEM") {
  const where = { deletedAt: null, isActive: true };
  if (zoneId) where.zoneId = Number(zoneId);
  const nodes = await nodeRepository.findMany({
    where,
    include: {
      reading: { select: { produksi: true, distribusi: true, billed: true, pemakaian: true } },
      type: { select: { name: true } },
    },
  });
  let totalProduksi = 0,
    totalDistribusi = 0,
    totalBilled = 0,
    totalPemakaian = 0,
    totalSR = 0;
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
  if (zoneId) {
    const zone = await zoneRepository.findById(Number(zoneId));
    if (zone?.targetNRW)
      rasioVsTarget = zone.targetNRW > 0 ? totalNRWPercent / zone.targetNRW : null;
  }
  return nrwRepository.upsert({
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
    calculationMethod: "STANDARD",
    computedBy: String(actorId),
  });
}

async function getNrwHistory(zoneId) {
  const where = {};
  if (zoneId) where.zoneId = Number(zoneId);
  return nrwRepository.model.findMany({ where, orderBy: { periodStart: "desc" }, take: 50 });
}

export { computeAndStoreNrw as calculateNrw, getNrwHistory };
