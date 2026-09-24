import BaseRepository from "./base.repository.js";
import prisma from "../lib/prisma.js";

class NodeRepository extends BaseRepository {
  constructor() {
    super("node");
  }

  async findByNodeId(nodeId, options = {}) {
    const { include } = options;
    return this.model.findFirst({
      where: { nodeId: String(nodeId), deletedAt: null },
      include,
    });
  }

  async findByZone(zoneId, options = {}) {
    const { include, where = {} } = options;
    return this.findMany({
      where: { zoneId: Number(zoneId), ...where },
      include: {
        type: { select: { id: true, code: true, name: true, color: true } },
        meterType: { select: { id: true, code: true, name: true, icon: true } },
        reading: { select: { produksi: true, distribusi: true, billed: true, pemakaian: true } },
        zone: { select: { id: true, name: true, code: true } },
        ...include,
      },
    });
  }

  async findAllWithRelations(options = {}) {
    const { where = {}, include = {} } = options;
    return this.findMany({
      where,
      include: {
        type: { select: { id: true, code: true, name: true, color: true } },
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
        zone: { select: { id: true, name: true, code: true } },
        ...include,
      },
    });
  }

  async findByIdWithRelations(id, options = {}) {
    const { include = {} } = options;
    return this.findById(id, {
      include: {
        type: { select: { id: true, code: true, name: true, color: true } },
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

  async updatePosition(id, posX, posY) {
    return this.update(id, { posX: Number(posX), posY: Number(posY) });
  }

  async updatePositions(positions) {
    return prisma.$transaction(
      positions.map((p) =>
        prisma.node.update({
          where: { id: Number(p.id) },
          data: { posX: Number(p.posX), posY: Number(p.posY) },
        })
      )
    );
  }

  async updateScadaCode(id, scadaCode) {
    return this.update(id, { scadaCode: scadaCode || null });
  }
}

export default new NodeRepository();
