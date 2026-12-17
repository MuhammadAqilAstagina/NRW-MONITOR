import BaseRepository from "./base.repository.ts";
import { safeFloat } from "../utils/formatters.ts";

interface RelationOptions {
  include?: Record<string, unknown>;
}

class ReadingRepository extends BaseRepository<"reading"> {
  constructor() {
    super("reading");
  }

  async findByNodeId<T = unknown>(
    nodeId: number | string,
    options: RelationOptions = {}
  ): Promise<T | null> {
    const { include } = options;
    return this.model.findFirst<T>({
      where: { nodeId: Number(nodeId) },
      include,
    });
  }

  async upsertReading(nodeId: number | string, data: Record<string, unknown>) {
    const { produksi, distribusi, billed, debitAir, pemakaian, nrw } = data;
    const periodStart = new Date();
    periodStart.setHours(0, 0, 0, 0);
    const periodEnd = new Date(periodStart);
    periodEnd.setDate(periodEnd.getDate() + 1);

    return this.model.upsert({
      where: { nodeId: Number(nodeId) },
      update: {
        produksi: produksi !== undefined ? safeFloat(produksi) : undefined,
        distribusi: distribusi !== undefined ? safeFloat(distribusi) : undefined,
        billed: billed !== undefined ? safeFloat(billed) : undefined,
        debitAir: debitAir !== undefined ? safeFloat(debitAir) : undefined,
        pemakaian: pemakaian !== undefined ? safeFloat(pemakaian) : undefined,
        nrw: nrw !== undefined ? safeFloat(nrw) : undefined,
      },
      create: {
        nodeId: Number(nodeId),
        periodStart,
        periodEnd,
        produksi: safeFloat(produksi) ?? 0,
        distribusi: safeFloat(distribusi) ?? 0,
        billed: safeFloat(billed) ?? 0,
        debitAir: safeFloat(debitAir),
        pemakaian: safeFloat(pemakaian),
        nrw: safeFloat(nrw),
      },
    });
  }
}

export default new ReadingRepository();
