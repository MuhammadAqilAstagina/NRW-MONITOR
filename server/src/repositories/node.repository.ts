import BaseRepository from "./base.repository.ts";
import prisma from "../lib/prisma.ts";

interface RelationOptions {
  include?: Record<string, unknown>;
}

interface NodeQueryOptions extends RelationOptions {
  where?: Record<string, unknown>;
}

class NodeRepository extends BaseRepository<"node"> {
  constructor() {
    super("node");
  }

  async findByNodeId<T = unknown>(nodeId: string | number, options: RelationOptions = {}) {
    const { include } = options;
    return this.model.findFirst<T>({
      where: { nodeId: String(nodeId), deletedAt: null },
      include,
    });
  }

  async findByZone(zoneId: number | string, options: NodeQueryOptions = {}) {
    const { include, where = {} } = options;
    return this.findMany({
      where: { zoneId: Number(zoneId), ...where },
      include: {
        type: { select: { id: true, code: true, name: true, color: true, description: true } },
        meterType: { select: { id: true, code: true, name: true, icon: true } },
        reading: { select: { produksi: true, distribusi: true, billed: true, pemakaian: true } },
        zone: { select: { id: true, name: true, code: true } },
        ...include,
      },
    });
  }

  async findAllWithRelations(options: NodeQueryOptions = {}) {
    const { where = {}, include = {} } = options;
    return this.findMany({
      where,
      include: {
        type: { select: { id: true, code: true, name: true, color: true, description: true } },
        meterType: { select: { id: true, code: true, name: true, icon: true } },
        reading: {
          select: {
            produksi: true,
            distribusi: true,
            billed: true,
            pemakaian: true,
            debitAir: true,
          },
        },
        sensors: true,
        zone: { select: { id: true, name: true, code: true } },
        ...include,
      },
    });
  }

  async findByIdWithRelations(id: number | string, options: RelationOptions = {}) {
    const { include = {} } = options;
    return this.findById(id, {
      include: {
        type: { select: { id: true, code: true, name: true, color: true, description: true } },
        meterType: { select: { id: true, code: true, name: true, icon: true } },
        reading: {
          select: {
            produksi: true,
            distribusi: true,
            billed: true,
            pemakaian: true,
            debitAir: true,
          },
        },
        sensors: true,
        zone: { select: { id: true, name: true, code: true } },
        edgesFrom: {
          select: {
            id: true,
            label: true,
            capacity: true,
            toNodeId: true,
            toNode: { select: { id: true, name: true, nodeId: true } },
          },
        },
        edgesTo: {
          select: {
            id: true,
            label: true,
            capacity: true,
            fromNodeId: true,
            fromNode: { select: { id: true, name: true, nodeId: true } },
          },
        },
        ...include,
      },
    });
  }

  async updatePosition(id: number | string, posX: number | string, posY: number | string) {
    return this.update(id, { posX: Number(posX), posY: Number(posY) });
  }

  async updatePositions(positions: Array<{ id: number; posX: number; posY: number }>) {
    return prisma.$transaction(
      positions.map((p) =>
        prisma.node.update({
          where: { id: Number(p.id) },
          data: { posX: Number(p.posX), posY: Number(p.posY) },
        })
      )
    );
  }

  async updateScadaCode(id: number | string, scadaCode: string | null) {
    return this.update(id, { scadaCode: scadaCode || null });
  }
}

export default new NodeRepository();
