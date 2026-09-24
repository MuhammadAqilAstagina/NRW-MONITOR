import BaseRepository from "./base.repository.js";

class NrwCalculationRepository extends BaseRepository {
  constructor() {
    super("nrwCalculation");
  }

  async upsert(data) {
    const { zoneId, periodStart, periodEnd, ...rest } = data;
    const where = {
      zoneId: zoneId ?? 0,
      periodStart: new Date(periodStart),
      periodEnd: new Date(periodEnd),
    };
    const existing = await this.model.findFirst({ where });
    if (existing) {
      return this.model.update({ where: { id: existing.id }, data: rest });
    }
    return this.model.create({
      data: { zoneId, periodStart: new Date(periodStart), periodEnd: new Date(periodEnd), ...rest },
    });
  }
}

export default new NrwCalculationRepository();
