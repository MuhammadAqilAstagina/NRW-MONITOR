import { reading as readingRepository } from "../repositories/index.js";
import { NotFoundError } from "../utils/errors.js";

async function getReadingByNodeId(nodeId) {
  const reading = await readingRepository.findByNodeId(nodeId);
  if (!reading) throw new NotFoundError("Reading", nodeId);
  return reading;
}

async function upsertReading(nodeId, data, _actorId) {
  const { produksi, distribusi, billed, debitAir, pemakaian } = data;
  const nrw = (produksi || 0) - (pemakaian || 0);
  return readingRepository.upsertReading(nodeId, {
    produksi,
    distribusi,
    billed,
    debitAir,
    pemakaian,
    nrw,
  });
}

async function getReadings(zoneId) {
  const where = {};
  if (zoneId) where.node = { zoneId: Number(zoneId) };
  return readingRepository.findMany({
    where,
    include: { node: { select: { nodeId: true, name: true } } },
  });
}

export { getReadingByNodeId, upsertReading, getReadings };
