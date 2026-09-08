const BaseRepository = require('./base.repository');

class NrwCalculationRepository extends BaseRepository {
  constructor() {
    super('nrwCalculation');
  }

  async upsert(data) {
    const { zoneId, periodStart, periodEnd, ...rest } = data;
    return this.model.upsert({
      where: {
        zoneId_periodStart_periodEnd: {
          zoneId: zoneId || 0,
          periodStart: new Date(periodStart),
          periodEnd: new Date(periodEnd),
        },
      },
      create: { zoneId, periodStart: new Date(periodStart), periodEnd: new Date(periodEnd), ...rest },
      update: rest,
    });
  }

  async findHistory(zoneId) {
    const where = {};
    if (zoneId) where.zoneId = Number(zoneId);
    return this.model.findMany({
      where,
      orderBy: { periodStart: 'desc' },
      take: 50,
    });
  }
}

module.exports = new NrwCalculationRepository();
