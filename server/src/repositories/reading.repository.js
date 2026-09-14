const BaseRepository = require('./base.repository');
const prisma = require('../lib/prisma');
const { safeFloat } = require('../utils/formatters');

class ReadingRepository extends BaseRepository {
  constructor() {
    super('reading');
  }

  async findByNodeId(nodeId, options = {}) {
    const { include } = options;
    return this.model.findFirst({
      where: { nodeId: Number(nodeId) },
      include,
    });
  }

  async upsertReading(nodeId, data) {
    const { produksi, distribusi, billed, debitAir, pemakaian, nrw } = data;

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

module.exports = new ReadingRepository();