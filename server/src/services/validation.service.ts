import prisma from "../lib/prisma.ts";

interface ValidationContext {
  zoneId?: string | number | null;
  id?: string | number | null;
}

type ValidateFn = (value: unknown, context: ValidationContext) => boolean | Promise<boolean>;

interface ValidationRule {
  field: string;
  validate: ValidateFn;
  message: string;
}

interface ValidationIssue {
  index?: number;
  field?: string;
  message: string;
  value?: unknown;
}

interface ValidationResult {
  valid: boolean;
  errors: ValidationIssue[];
}

const rules: Record<string, ValidationRule[]> = {
  node: [
    {
      field: "sr",
      validate: (v) => v == null || (v as number) >= 0,
      message: "SR harus >= 0",
    },
    {
      field: "scadaCode",
      validate: async (v, ctx) => {
        if (!v) return true;
        const existing = await prisma.node.findFirst({
          where: {
            scadaCode: v as string,
            zoneId: ctx.zoneId ? Number(ctx.zoneId) : null,
            deletedAt: null,
            id: ctx.id ? { not: Number(ctx.id) } : undefined,
          },
        });
        return !existing;
      },
      message: "SCADA Code harus unik per zona",
    },
  ],
  zone: [
    {
      field: "code",
      validate: (v) => !!v && (v as string).trim().length > 0,
      message: "Kode zona wajib diisi",
    },
    {
      field: "name",
      validate: (v) => !!v && (v as string).trim().length > 0,
      message: "Nama zona wajib diisi",
    },
  ],
  edge: [
    {
      field: "fromNodeId",
      validate: (v) => v != null && (v as number) > 0,
      message: "Node asal wajib diisi",
    },
    {
      field: "toNodeId",
      validate: (v) => v != null && (v as number) > 0,
      message: "Node tujuan wajib diisi",
    },
  ],
};

async function validateEntity(
  entityType: string,
  data: Record<string, unknown>,
  context: ValidationContext = {}
): Promise<ValidationResult> {
  const entityRules = rules[entityType];
  if (!entityRules) return { valid: true, errors: [] };
  const errors: ValidationIssue[] = [];
  for (const rule of entityRules) {
    const value = data[rule.field];
    try {
      const result = await rule.validate(value, context);
      if (!result) errors.push({ field: rule.field, message: rule.message, value });
    } catch {
      errors.push({ field: rule.field, message: rule.message, value });
    }
  }
  return { valid: errors.length === 0, errors };
}

async function validateNodeImport(
  nodes: Array<Record<string, unknown>>
): Promise<ValidationResult> {
  const errors: ValidationIssue[] = [];
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (!node.nodeId) errors.push({ index: i, field: "nodeId", message: "nodeId required" });
    if (!node.name) errors.push({ index: i, field: "name", message: "name required" });
    if (!node.typeId) errors.push({ index: i, field: "typeId", message: "typeId required" });
  }
  return { valid: errors.length === 0, errors };
}

async function getDataQualitySummary() {
  const [totalNodes, nodesWithoutZone, nodesWithoutReading, totalEdges] = await Promise.all([
    prisma.node.count({ where: { deletedAt: null } }),
    prisma.node.count({ where: { deletedAt: null, zoneId: null } }),
    prisma.node.count({ where: { deletedAt: null, reading: null } }),
    prisma.edge.count({ where: { deletedAt: null } }),
  ]);
  const issues = nodesWithoutZone + nodesWithoutReading;
  const score =
    totalNodes > 0
      ? Math.max(
          0,
          Math.round(((totalNodes - nodesWithoutZone - nodesWithoutReading) / totalNodes) * 100)
        )
      : 100;
  return { score, totalNodes, totalEdges, nodesWithoutZone, nodesWithoutReading, issues };
}

type QualityValue = { nodeId: number; nodeCode: string; nodeName: string; zone: string | null; parameter: string; value: number };

function quartiles(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  const median = (items: number[]) => {
    const middle = Math.floor(items.length / 2);
    return items.length % 2 ? items[middle] : (items[middle - 1] + items[middle]) / 2;
  };
  const middle = Math.floor(sorted.length / 2);
  return { q1: median(sorted.slice(0, middle)), q3: median(sorted.slice(sorted.length % 2 ? middle + 1 : middle)) };
}

async function getDataQualityReport(zoneId?: string | number, staleMinutes = 30, multiplier = 1.5) {
  const nodes = await prisma.node.findMany({
    where: { deletedAt: null, ...(zoneId ? { zoneId: Number(zoneId) } : {}) },
    include: { zone: { select: { name: true } }, reading: true, sensors: true },
  });
  const now = Date.now();
  const missing = nodes.flatMap((node) => {
    const fields = [
      ...(!node.reading ? ["reading"] : []),
      ...(node.reading?.debitAir == null ? ["debitAir"] : []),
      ...(node.reading?.pemakaian == null ? ["pemakaian"] : []),
      ...(node.reading?.nrw == null ? ["nrw"] : []),
      ...(node.sensors.length === 0 ? ["sensor"] : []),
      ...(!node.lastDataAt || now - node.lastDataAt.getTime() > staleMinutes * 60_000 ? ["lastDataAt"] : []),
    ];
    return fields.map((field) => ({ nodeId: node.id, nodeCode: node.nodeId, nodeName: node.name, zone: node.zone?.name ?? null, field }));
  });
  const values: QualityValue[] = [];
  for (const node of nodes) {
    const readings = node.reading;
    for (const [parameter, value] of Object.entries({ lps: node.lps, currentPressure: node.currentPressure, ...(readings ?? {}) })) {
      if (parameter !== "id" && parameter !== "nodeId" && parameter !== "periodStart" && parameter !== "periodEnd" && typeof value === "number" && Number.isFinite(value))
        values.push({ nodeId: node.id, nodeCode: node.nodeId, nodeName: node.name, zone: node.zone?.name ?? null, parameter, value });
    }
    for (const sensor of node.sensors) values.push({ nodeId: node.id, nodeCode: node.nodeId, nodeName: node.name, zone: node.zone?.name ?? null, parameter: sensor.instrument, value: sensor.value });
  }
  const groups = new Map<string, QualityValue[]>();
  for (const value of values) groups.set(value.parameter, [...(groups.get(value.parameter) ?? []), value]);
  const outliers = [...groups].flatMap(([parameter, group]) => {
    if (group.length < 4) return [];
    const { q1, q3 } = quartiles(group.map((item) => item.value));
    const iqr = q3 - q1;
    const lower = q1 - multiplier * iqr;
    const upper = q3 + multiplier * iqr;
    return group.filter((item) => item.value < lower || item.value > upper).map((item) => ({ ...item, parameter, q1, q3, lower, upper, severity: Math.abs(item.value - (item.value < lower ? lower : upper)) > 2 * iqr ? "HIGH" : "LOW" }));
  });
  return { generatedAt: new Date().toISOString(), method: `IQR ${multiplier}x`, missing, outliers, summary: { missing: missing.length, outliers: outliers.length } };
}

export { validateEntity, getDataQualitySummary, getDataQualityReport, validateNodeImport };
