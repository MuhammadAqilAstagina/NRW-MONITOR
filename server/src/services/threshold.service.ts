import type { Node, Zone } from "@prisma/client";
import { node as nodeRepository, zone as zoneRepository } from "../repositories/index.ts";

const ALERT_STATUSES = new Set(["OFFLINE", "ERROR"]);

interface ZoneThresholdStatus {
  configured: boolean;
  targetNRW: number | null;
  totalNodes: number;
  nodesWithAlerts: number;
}

async function getZoneThresholdStatus(zoneId: number | string): Promise<ZoneThresholdStatus> {
  const zone = await zoneRepository.findById<Zone>(zoneId);
  if (!zone) {
    return { configured: false, targetNRW: null, totalNodes: 0, nodesWithAlerts: 0 };
  }

  const nodes = await nodeRepository.findMany<Node>({
    where: { zoneId: Number(zoneId), isActive: true },
  });
  const nodesWithAlerts = nodes.filter((n) => ALERT_STATUSES.has(n.status)).length;

  return {
    configured: true,
    targetNRW: zone.targetNRW ?? null,
    totalNodes: nodes.length,
    nodesWithAlerts,
  };
}

export { getZoneThresholdStatus };
export type { ZoneThresholdStatus };
