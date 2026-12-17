import prisma from "../lib/prisma.ts";
import { cacheDelPattern } from "../lib/redis.ts";
import type { TelemetryRecord } from "./zona1.mapper.ts";
import { upsertMany } from "../repositories/nodeSensor.repository.ts";

type TelemetryIO = { to(room: string): { emit(event: string, payload: unknown): void } };

const NODES_CACHE_TTL_MS = 30_000;
let nodesCachePurgedAt = 0;

export async function applyTelemetry(records: TelemetryRecord[], io: TelemetryIO): Promise<void> {
  const nodes = await prisma.node.findMany({ where: { deletedAt: null } });
  let nodesCacheDirty = false;
  for (const record of records) {
    const mappedNodes = nodes.filter((node) =>
      /^\d+$/.test(node.scadaCode ?? "") && Number(node.scadaCode) === record.stationId
    );
    for (const node of mappedNodes) {
      if (node.isLocked) continue;
      const statusChanged = node.status !== record.status;
      const updated = await prisma.node.update({
        where: { id: node.id },
        data: { lps: record.lps ?? (record.hasFlow ? node.lps : 0), status: record.status, lastDataAt: record.lastDataAt },
      });
      await upsertMany(record.sensors.map((sensor) => ({ ...sensor, nodeId: node.id })));
      if (node.zoneId) {
        const payload = {
          nodeId: updated.nodeId,
          lps: updated.lps,
          lastDataAt: updated.lastDataAt?.toISOString() ?? null,
          // snapshot sensor hanya dikirim bila ada isinya agar client tidak
          // menghapus daftar sensor yang sudah tampil
          ...(record.sensors.length > 0 ? { sensors: record.sensors } : {}),
        };
        io.to(`zone:${node.zoneId}`).emit("telemetry:update", payload);
        if (statusChanged) io.to(`zone:${node.zoneId}`).emit("status:update", { ...payload, status: updated.status, isLocked: updated.isLocked });
      }
      if (statusChanged) await cacheDelPattern("nrw:nodes:*");
      else if (record.sensors.length > 0) nodesCacheDirty = true;
    }
  }
  // Sensor values change every tick; purge node cache periodically (not per tick)
  // so GET /api/nodes returns fresh sensors without thrashing Redis.
  if (nodesCacheDirty && Date.now() - nodesCachePurgedAt >= NODES_CACHE_TTL_MS) {
    await cacheDelPattern("nrw:nodes:*");
    nodesCachePurgedAt = Date.now();
  }
}
