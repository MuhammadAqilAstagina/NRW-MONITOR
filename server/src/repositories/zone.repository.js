const BaseRepository = require('./base.repository');

class ZoneRepository extends BaseRepository {
  constructor() {
    super('zone');
  }

  async findByCode(code) {
    return this.model.findFirst({
      where: { code: String(code), deletedAt: null },
      include: { dmaConfig: true },
    });
  }

  async findAllWithConfig(options = {}) {
    const { where = {}, include = {} } = options;
    return this.findMany({
      where,
      include: { dmaConfig: true, _count: { select: { nodes: true } }, ...include },
    });
  }

  async findByIdWithConfig(id, options = {}) {
    const { include = {} } = options;
    return this.findById(id, {
      include: { dmaConfig: true, nodes: { include: { type: true } }, ...include },
    });
  }
}

module.exports = new ZoneRepository();