import type { NrwCalculation, Zone } from "@prisma/client";
import {
  nrwCalculation as nrwRepository,
  node as nodeRepository,
  zone as zoneRepository,
} from "../repositories/index.ts";
import type { ActorId } from "../types/index.ts";

interface NrwNodeRow {
  sr: number | null;
  reading: {
    produksi: number | null;
    distribusi: number | null;
    billed: number | null;
    pemakaian: number | null;
  } | null;
}

async function computeAndStoreNrw(
  zoneId?: string | number | null,
  periodStart?: string | number | Date,
  periodEnd?: string | number | Date,
  actorId: ActorId = "SYSTEM"
) {
  const where: Record<string, unknown> = { deletedAt: null, isActive: true };
  if (zoneId) where.zoneId = Number(zoneId);
  const nodes = await nodeRepository.findMany<NrwNodeRow>({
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
  let rasioVsTarget: number | null = null;
  if (zoneId) {
    const zone = await zoneRepository.findById<Zone>(Number(zoneId));
    if (zone?.targetNRW)
      rasioVsTarget = zone.targetNRW > 0 ? totalNRWPercent / zone.targetNRW : null;
  }
  return nrwRepository.upsert({
    zoneId: zoneId ? Number(zoneId) : null,
    periodStart: new Date(periodStart ?? Date.now()),
    periodEnd: new Date(periodEnd ?? Date.now()),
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

async function getNrwHistory(zoneId?: unknown) {
  const where: Record<string, unknown> = {};
  if (zoneId) where.zoneId = Number(zoneId);
  return nrwRepository.findManyRaw<NrwCalculation>({
    where,
    orderBy: { periodStart: "desc" },
    take: 50,
  });
}

export { computeAndStoreNrw as calculateNrw, getNrwHistory };
