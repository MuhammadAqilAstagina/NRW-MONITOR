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
      field: "maxFlowMeter",
      validate: (v) => v == null || (v as number) >= 0,
      message: "Max flow meter harus >= 0",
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

export { validateEntity, getDataQualitySummary, validateNodeImport };
