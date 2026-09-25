import BaseRepository from "./base.repository.ts";
import type { NrwCalculation } from "@prisma/client";

interface NrwUpsertData {
  zoneId?: number | null;
  periodStart: Date | string;
  periodEnd: Date | string;
  [key: string]: unknown;
}

class NrwCalculationRepository extends BaseRepository<"nrwCalculation"> {
  constructor() {
    super("nrwCalculation");
  }

  async upsert(data: NrwUpsertData): Promise<NrwCalculation> {
    const { zoneId, periodStart, periodEnd, ...rest } = data;
    const where = {
      zoneId: zoneId ?? 0,
      periodStart: new Date(periodStart),
      periodEnd: new Date(periodEnd),
    };
    const existing = await this.model.findFirst<NrwCalculation>({ where });
    if (existing) {
      return this.model.update<NrwCalculation>({ where: { id: existing.id }, data: rest });
    }
    return this.model.create<NrwCalculation>({
      data: { zoneId, periodStart: new Date(periodStart), periodEnd: new Date(periodEnd), ...rest },
    });
  }
}

export default new NrwCalculationRepository();
