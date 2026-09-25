import { reading as readingRepository } from "../repositories/index.ts";
import { NotFoundError } from "../utils/errors.ts";
import type { ActorId } from "../types/index.ts";

interface ReadingPayload {
  produksi?: unknown;
  distribusi?: unknown;
  billed?: unknown;
  debitAir?: unknown;
  pemakaian?: unknown;
}

async function getReadingByNodeId(nodeId: number | string) {
  const reading = await readingRepository.findByNodeId(nodeId);
  if (!reading) throw new NotFoundError("Reading", nodeId);
  return reading;
}

async function upsertReading(nodeId: number | string, data: ReadingPayload, _actorId?: ActorId) {
  const { produksi, distribusi, billed, debitAir, pemakaian } = data;
  const nrw = ((produksi as number) || 0) - ((pemakaian as number) || 0);
  return readingRepository.upsertReading(nodeId, {
    produksi,
    distribusi,
    billed,
    debitAir,
    pemakaian,
    nrw,
  });
}

async function getReadings(zoneId?: string | number) {
  const where: Record<string, unknown> = {};
  if (zoneId) where.node = { zoneId: Number(zoneId) };
  return readingRepository.findMany({
    where,
    include: { node: { select: { nodeId: true, name: true } } },
  });
}

export { getReadingByNodeId, upsertReading, getReadings };
