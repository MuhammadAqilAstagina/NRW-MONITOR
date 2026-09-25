import type { Prisma } from "@prisma/client";
import { edge as edgeRepository, node as nodeRepository } from "../repositories/index.ts";
import { NotFoundError, ValidationError, ConflictError } from "../utils/errors.ts";
import { safeFloat } from "../utils/formatters.ts";
import prisma from "../lib/prisma.ts";
import type { ActorId } from "../types/index.ts";

interface EdgeInput {
  fromNodeId?: number | string;
  toNodeId?: number | string;
  label?: string | null;
  capacity?: unknown;
  direction?: string;
  diameter?: unknown;
  material?: string | null;
  length?: unknown;
  roughness?: unknown;
}

interface TopologySuggestion {
  fromNodeId: string;
  toNodeId: string;
  label: string;
  confidence: number;
}

interface BulkIssue {
  index: number;
  message: string;
}

async function getEdges(zoneId?: unknown) {
  return zoneId
    ? await edgeRepository.findByZone(Number(zoneId))
    : await edgeRepository.findAllWithNodes();
}

async function createEdge(input: EdgeInput, _actorId?: ActorId) {
  const {
    fromNodeId,
    toNodeId,
    label,
    capacity,
    direction,
    diameter,
    material,
    length,
    roughness,
  } = input;
  if (!fromNodeId || !toNodeId) throw new ValidationError("fromNodeId & toNodeId required");

  const existing = await edgeRepository.findByNodes(fromNodeId, toNodeId);
  if (existing) throw new ConflictError("Edge already exists");

  const edge = await edgeRepository.create(
    {
      fromNodeId: Number(fromNodeId),
      toNodeId: Number(toNodeId),
      label: label || null,
      capacity: safeFloat(capacity),
      direction: direction || "one_way",
      diameter: safeFloat(diameter),
      material: material || null,
      length: safeFloat(length),
      roughness: safeFloat(roughness),
    },
    { include: { fromNode: true, toNode: true } }
  );

  return edge;
}

async function bulkCreateEdges(edges: EdgeInput[], _actorId?: ActorId) {
  const created: unknown[] = [];
  const skipped: BulkIssue[] = [];
  const errors: BulkIssue[] = [];

  for (let i = 0; i < edges.length; i++) {
    const {
      fromNodeId,
      toNodeId,
      label,
      capacity,
      direction,
      diameter,
      material,
      length,
      roughness,
    } = edges[i];
    try {
      if (!fromNodeId || !toNodeId) {
        errors.push({ index: i, message: "fromNodeId & toNodeId required" });
        continue;
      }

      const fromNode = await nodeRepository.findByNodeId<{ id: number }>(String(fromNodeId));
      const toNode = await nodeRepository.findByNodeId<{ id: number }>(String(toNodeId));
      if (!fromNode) {
        skipped.push({ index: i, message: `Node "${fromNodeId}" not found` });
        continue;
      }
      if (!toNode) {
        skipped.push({ index: i, message: `Node "${toNodeId}" not found` });
        continue;
      }

      const existing = await edgeRepository.findByNodes(fromNode.id, toNode.id);
      if (existing) {
        skipped.push({ index: i, message: `Edge ${fromNodeId}→${toNodeId} already exists` });
        continue;
      }

      const edge = await edgeRepository.create(
        {
          fromNodeId: fromNode.id,
          toNodeId: toNode.id,
          label: label || null,
          capacity: safeFloat(capacity),
          direction: direction || "one_way",
          diameter: safeFloat(diameter),
          material: material || null,
          length: safeFloat(length),
          roughness: safeFloat(roughness),
        },
        { include: { fromNode: true, toNode: true } }
      );

      created.push(edge);
    } catch (e) {
      errors.push({ index: i, message: e instanceof Error ? e.message : String(e) });
    }
  }

  return { created: created.length, skipped: skipped.length, errors, edges: created };
}

const TOPOLOGY_RULES: Record<string, string[]> = {
  SRC: ["PS", "RES"],
  PS: ["RES", "IRS"],
  RES: ["DMZ", "DMA"],
  IRS: ["DMZ", "DMA"],
  DMZ: ["DMA"],
  DMA: [],
};

async function suggestTopology(zoneId?: unknown) {
  const where: Prisma.NodeWhereInput = { deletedAt: null };
  if (zoneId) where.zoneId = Number(zoneId);

  const nodes = await prisma.node.findMany({
    where,
    select: { id: true, nodeId: true, type: { select: { code: true } } },
  });

  const nodeTypeMap: Record<string, typeof nodes> = {};
  for (const node of nodes) {
    const code = node.type?.code;
    if (code) {
      if (!nodeTypeMap[code]) nodeTypeMap[code] = [];
      nodeTypeMap[code].push(node);
    }
  }

  const suggestions: TopologySuggestion[] = [];
  const existingEdges = await prisma.edge.findMany({
    where: { deletedAt: null },
    select: { fromNodeId: true, toNodeId: true },
  });
  const existingSet = new Set(existingEdges.map((e) => `${e.fromNodeId}-${e.toNodeId}`));

  for (const [fromType, toTypes] of Object.entries(TOPOLOGY_RULES)) {
    const fromNodes = nodeTypeMap[fromType] || [];
    if (fromNodes.length === 0 || toTypes.length === 0) continue;

    for (const from of fromNodes) {
      for (const toType of toTypes) {
        const toNodes = nodeTypeMap[toType] || [];
        for (const to of toNodes) {
          if (from.id === to.id) continue;
          if (existingSet.has(`${from.id}-${to.id}`)) continue;
          suggestions.push({
            fromNodeId: from.nodeId,
            toNodeId: to.nodeId,
            label: `${fromType} → ${toType}`,
            confidence: toTypes.indexOf(toType) === 0 ? 0.9 : 0.7,
          });
        }
      }
    }
  }

  return { suggestions, totalNodes: nodes.length, totalExistingEdges: existingEdges.length };
}

function buildEdgeUpdateData({
  label,
  capacity,
  direction,
  diameter,
  material,
  length,
  roughness,
}: EdgeInput) {
  const data: Record<string, unknown> = {};
  if (label !== undefined) data.label = label || null;
  if (capacity !== undefined) data.capacity = safeFloat(capacity);
  if (direction !== undefined) data.direction = direction;
  if (diameter !== undefined) data.diameter = safeFloat(diameter);
  if (material !== undefined) data.material = material;
  if (length !== undefined) data.length = safeFloat(length);
  if (roughness !== undefined) data.roughness = safeFloat(roughness);
  return data;
}

async function updateEdge(id: number | string, fields: EdgeInput, _actorId?: ActorId) {
  id = Number(id);
  const existing = await edgeRepository.findById(id);
  if (!existing) throw new NotFoundError("Edge", id);

  const data = buildEdgeUpdateData(fields);
  const edge = await edgeRepository.update(id, data, { include: { fromNode: true, toNode: true } });
  return edge;
}

async function deleteEdge(id: number | string, _actorId?: ActorId) {
  id = Number(id);
  const existing = await edgeRepository.findById(id);
  if (!existing) throw new NotFoundError("Edge", id);

  await edgeRepository.softDelete(id);
  return { message: "Edge soft deleted" };
}

export { getEdges, createEdge, bulkCreateEdges, suggestTopology, updateEdge, deleteEdge };
