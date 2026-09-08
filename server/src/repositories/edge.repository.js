const BaseRepository = require('./base.repository');

class EdgeRepository extends BaseRepository {
  constructor() {
    super('edge');
  }

  async findByNodes(fromNodeId, toNodeId) {
    return this.model.findFirst({
      where: {
        fromNodeId: Number(fromNodeId),
        toNodeId: Number(toNodeId),
        deletedAt: null,
      },
    });
  }

  async findByZone(zoneId, options = {}) {
    const { include } = options;
    return this.findMany({
      where: {
        OR: [
          { fromNode: { zoneId: Number(zoneId) } },
          { toNode: { zoneId: Number(zoneId) } },
        ],
      },
      include: { fromNode: true, toNode: true, ...include },
    });
  }

  async findAllWithNodes(options = {}) {
    const { where = {}, include = {} } = options;
    return this.findMany({
      where,
      include: { fromNode: true, toNode: true, ...include },
    });
  }
}

module.exports = new EdgeRepository();