import BaseRepository from "./base.repository.ts";
import type { Edge } from "@prisma/client";

interface RelationOptions {
  include?: Record<string, unknown>;
}

interface EdgeQueryOptions extends RelationOptions {
  where?: Record<string, unknown>;
}

class EdgeRepository extends BaseRepository<"edge"> {
  constructor() {
    super("edge");
  }

  async findByNodes(
    fromNodeId: number | string,
    toNodeId: number | string
  ): Promise<Edge | null> {
    return this.model.findFirst<Edge>({
      where: {
        fromNodeId: Number(fromNodeId),
        toNodeId: Number(toNodeId),
        deletedAt: null,
      },
    });
  }

  async findByZone(zoneId: number | string, options: RelationOptions = {}) {
    const { include } = options;
    return this.findMany({
      where: {
        OR: [{ fromNode: { zoneId: Number(zoneId) } }, { toNode: { zoneId: Number(zoneId) } }],
      },
      include: { fromNode: true, toNode: true, ...include },
    });
  }

  async findAllWithNodes(options: EdgeQueryOptions = {}) {
    const { where = {}, include = {} } = options;
    return this.findMany({
      where,
      include: { fromNode: true, toNode: true, ...include },
    });
  }
}

export default new EdgeRepository();
