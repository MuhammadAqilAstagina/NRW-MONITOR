import express, { type Request, type Response } from "express";
import { apiResponse } from "../utils/formatters.ts";
import { requireRole } from "../middleware/auth.ts";
import { node as nodeRepository } from "../repositories/index.ts"; // untuk bulk-create validasi findByNodeId
import { node as nodeService } from "../services/index.ts"; // untuk hardDeleteAllSoftDeleted
import prisma from "../lib/prisma.ts";
import { ValidationError } from "../utils/errors.ts";
import { cacheDelPattern } from "../lib/redis.ts";

const router = express.Router();

router.post(
  "/bulk-create",
  requireRole("ADMIN"),
  async (req: Request<Record<string, string>>, res: Response) => {
    try {
      const { nodes } = req.body;
      if (!Array.isArray(nodes) || nodes.length === 0)
        throw new ValidationError("nodes array required");
      if (nodes.length > 100) throw new ValidationError("Maximum 100 nodes per bulk create");

      for (const data of nodes) {
        if (!data.nodeId || !data.name || !data.typeId) {
          throw new ValidationError("nodeId, name, typeId required for each node");
        }
        const existing = await nodeRepository.findByNodeId(data.nodeId);
        if (existing) throw new ValidationError(`Node ID ${data.nodeId} already exists`);
      }

      const result = await prisma.$transaction(async (tx) => {
        const createdLocal = [];
        for (const data of nodes) {
          const node = await tx.node.create({
            data: {
              nodeId: data.nodeId,
              name: data.name,
              typeId: Number(data.typeId),
              meterTypeId: data.meterTypeId ? Number(data.meterTypeId) : null,
              meterTypeValue:
                data.meterTypeValue !== null && data.meterTypeValue !== undefined
                  ? Number(data.meterTypeValue)
                  : null,
              zoneId: data.zoneId ? Number(data.zoneId) : null,
              location: data.location || null,
              description: data.description || null,
              sr: data.sr !== null && data.sr !== undefined ? Number(data.sr) : null,
              maxFlowMeter:
                data.maxFlowMeter !== null && data.maxFlowMeter !== undefined
                  ? Number(data.maxFlowMeter)
                  : null,
              scadaCode: data.scadaCode || null,
              posX: data.posX !== null && data.posX !== undefined ? Number(data.posX) : null,
              posY: data.posY !== null && data.posY !== undefined ? Number(data.posY) : null,
            },
          });
          createdLocal.push(node);
        }
        return createdLocal;
      });

      await cacheDelPattern("nrw:nodes:*");
      await cacheDelPattern("nrw:totals:*");

      const io = req.app.get("io");
      if (io) io.emit("node:created", {});

      apiResponse(res, { data: { count: result.length, nodes: result }, status: 201 });
    } catch (error) {
      if (error instanceof ValidationError)
        return apiResponse(res, { success: false, error: error.message, status: 400 });
      console.error("Bulk create nodes error:", error);
      apiResponse(res, {
        success: false,
        error: error instanceof Error && error.message ? error.message : "Internal server error",
        status: 500,
      });
    }
  }
);

router.delete(
  "/bulk-delete",
  requireRole("ADMIN"),
  async (req: Request<Record<string, string>>, res: Response) => {
    try {
      const { ids } = req.body;
      if (!Array.isArray(ids) || ids.length === 0) throw new ValidationError("ids array required");
      if (ids.length > 100) throw new ValidationError("Maximum 100 nodes per bulk delete");

      let count = 0;
      const deletedZoneIds = new Set();
      await prisma.$transaction(async (tx) => {
        for (const id of ids) {
          const node = await tx.node.findUnique({ where: { id: Number(id) } });
          if (!node) continue;

          if (node.zoneId) deletedZoneIds.add(node.zoneId);

          await tx.reading.deleteMany({ where: { nodeId: node.id } });
          await tx.edge.updateMany({
            where: { OR: [{ fromNodeId: node.id }, { toNodeId: node.id }] },
            data: { deletedAt: new Date() },
          });
          await tx.node.update({
            where: { id: node.id },
            data: { deletedAt: new Date() },
          });
          count++;
        }
      });

      await cacheDelPattern("nrw:nodes:*");
      await cacheDelPattern("nrw:edges:*");
      await cacheDelPattern("nrw:totals:*");

      const io = req.app.get("io");
      if (io) {
        if (deletedZoneIds.size > 0) {
          for (const zoneId of deletedZoneIds) {
            io.to("zone:" + zoneId).emit("node:deleted", {});
          }
        } else {
          io.emit("node:deleted", {});
        }
      }

      apiResponse(res, { data: { deleted: count } });
    } catch (error) {
      if (error instanceof ValidationError)
        return apiResponse(res, { success: false, error: error.message, status: 400 });
      console.error("Bulk delete nodes error:", error);
      apiResponse(res, {
        success: false,
        error: error instanceof Error && error.message ? error.message : "Internal server error",
        status: 500,
      });
    }
  }
);

router.put(
  "/bulk-update-zone",
  requireRole("ADMIN"),
  async (req: Request<Record<string, string>>, res: Response) => {
    try {
      const { ids, zoneId } = req.body;
      if (!Array.isArray(ids) || ids.length === 0) throw new ValidationError("ids array required");

      let count = 0;
      await prisma.$transaction(async (tx) => {
        for (const id of ids) {
          const node = await tx.node.findUnique({ where: { id: Number(id) } });
          if (!node) continue;

          await tx.node.update({
            where: { id: Number(id) },
            data: { zoneId: zoneId ? Number(zoneId) : null },
          });
          count++;
        }
      });

      await cacheDelPattern("nrw:nodes:*");
      await cacheDelPattern("nrw:totals:*");

      const io = req.app.get("io");
      if (io) io.emit("node:updated", {});

      apiResponse(res, { data: { updated: count } });
    } catch (error) {
      if (error instanceof ValidationError)
        return apiResponse(res, { success: false, error: error.message, status: 400 });
      console.error("Bulk update zone error:", error);
      apiResponse(res, {
        success: false,
        error: error instanceof Error && error.message ? error.message : "Internal server error",
        status: 500,
      });
    }
  }
);

router.post(
  "/bulk-hard-delete",
  requireRole("ADMIN"),
  async (req: Request<Record<string, string>>, res: Response) => {
    try {
      const { ids } = req.body;
      let result;

      if (Array.isArray(ids) && ids.length > 0) {
        if (ids.length > 100) throw new ValidationError("Maximum 100 nodes per bulk hard delete");
        let count = 0;
        await prisma.$transaction(async (tx) => {
          for (const id of ids) {
            const node = await tx.node.findUnique({ where: { id: Number(id) } });
            if (!node || !node.deletedAt) continue;
            await tx.reading.deleteMany({ where: { nodeId: node.id } });
            await tx.edge.deleteMany({
              where: {
                OR: [{ fromNodeId: node.id }, { toNodeId: node.id }],
                deletedAt: { not: null },
              },
            });
            await tx.node.delete({ where: { id: node.id } });
            count++;
          }
        });
        result = { deleted: count };
      } else {
        result = await nodeService.hardDeleteAllSoftDeleted();
      }

      await cacheDelPattern("nrw:nodes:*");
      await cacheDelPattern("nrw:edges:*");
      await cacheDelPattern("nrw:totals:*");

      const io = req.app.get("io");
      if (io) io.emit("node:deleted", {});

      apiResponse(res, { data: result });
    } catch (error) {
      if (error instanceof ValidationError)
        return apiResponse(res, { success: false, error: error.message, status: 400 });
      console.error("Bulk hard delete nodes error:", error);
      apiResponse(res, {
        success: false,
        error: error instanceof Error && error.message ? error.message : "Internal server error",
        status: 500,
      });
    }
  }
);

export default router;
