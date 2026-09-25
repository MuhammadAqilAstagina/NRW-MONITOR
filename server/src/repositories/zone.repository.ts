import BaseRepository from "./base.repository.ts";
import type { Zone } from "@prisma/client";

interface RelationOptions {
  include?: Record<string, unknown>;
}

interface ZoneQueryOptions extends RelationOptions {
  where?: Record<string, unknown>;
}

class ZoneRepository extends BaseRepository<"zone"> {
  constructor() {
    super("zone");
  }

  async findByCode(code: string | number): Promise<Zone | null> {
    return this.model.findFirst<Zone>({
      where: { code: String(code), deletedAt: null },
    });
  }

  async findAllWithConfig<T = unknown>(options: ZoneQueryOptions = {}): Promise<T[]> {
    const { where = {}, include = {} } = options;
    return this.findMany<T>({
      where,
      include: { _count: { select: { nodes: true } }, ...include },
    });
  }

  async findByIdWithConfig(id: number | string, options: RelationOptions = {}) {
    const { include = {} } = options;
    return this.findById(id, {
      include: { nodes: { include: { type: true } }, ...include },
    });
  }
}

export default new ZoneRepository();
