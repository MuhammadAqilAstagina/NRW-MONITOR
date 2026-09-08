const BaseRepository = require('./base.repository');
const prisma = require('../lib/prisma');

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
    
    const parseOrNull = (val) => val !== undefined && val !== '' && val !== null ? Number.parseFloat(val) : null;
    const parseOrZero = (val) => val !== undefined && val !== '' && val !== null ? Number.parseFloat(val) : 0;

    return this.model.upsert({
      where: { nodeId: Number(nodeId) },
      update: {
        produksi: produksi !== undefined ? Number.parseFloat(produksi) : undefined,
        distribusi: distribusi !== undefined ? Number.parseFloat(distribusi) : undefined,
        billed: billed !== undefined ? Number.parseFloat(billed) : undefined,
        debitAir: debitAir !== undefined ? parseOrNull(debitAir) : undefined,
        pemakaian: pemakaian !== undefined ? parseOrNull(pemakaian) : undefined,
        nrw: nrw !== undefined ? Number.parseFloat(nrw) : undefined,
      },
      create: {
        nodeId: Number(nodeId),
        produksi: parseOrZero(produksi),
        distribusi: parseOrZero(distribusi),
        billed: parseOrZero(billed),
        debitAir: parseOrNull(debitAir),
        pemakaian: parseOrNull(pemakaian),
        nrw: parseOrNull(nrw),
      },
    });
  }
}

module.exports = new ReadingRepository();