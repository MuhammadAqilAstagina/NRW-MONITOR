import BaseRepository from "./base.repository.js";

class ZoneRepository extends BaseRepository {
  constructor() {
    super("zone");
  }

  async findByCode(code) {
    return this.model.findFirst({
      where: { code: String(code), deletedAt: null },
    });
  }

  async findAllWithConfig(options = {}) {
    const { where = {}, include = {} } = options;
    return this.findMany({
      where,
      include: { _count: { select: { nodes: true } }, ...include },
    });
  }

  async findByIdWithConfig(id, options = {}) {
    const { include = {} } = options;
    return this.findById(id, {
      include: { nodes: { include: { type: true } }, ...include },
    });
  }
}

export default new ZoneRepository();
