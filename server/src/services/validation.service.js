const prisma = require('../lib/prisma');

const rules = {
  node: [
    { field: 'sr', validate: (v) => v == null || v >= 0, message: 'SR harus >= 0' },
    { field: 'flowMeter', validate: (v) => v == null || v >= 0, message: 'Flow meter harus >= 0' },
    {
      field: 'scadaCode',
      validate: async (v, ctx) => {
        if (!v) return true;
        const existing = await prisma.node.findFirst({
          where: { scadaCode: v, zoneId: ctx.zoneId ? Number(ctx.zoneId) : null, deletedAt: null, id: ctx.id ? { not: Number(ctx.id) } : undefined },
        });
        return !existing;
      },
      message: 'SCADA Code harus unik per zona',
    },
  ],
  zone: [
    { field: 'code', validate: (v) => !!v && v.trim().length > 0, message: 'Kode zona wajib diisi' },
    { field: 'name', validate: (v) => !!v && v.trim().length > 0, message: 'Nama zona wajib diisi' },
  ],
  edge: [
    { field: 'fromNodeId', validate: (v) => v != null && v > 0, message: 'Node asal wajib diisi' },
    { field: 'toNodeId', validate: (v) => v != null && v > 0, message: 'Node tujuan wajib diisi' },
  ],
};

async function validateEntity(entityType, data, context = {}) {
  const entityRules = rules[entityType];
  if (!entityRules) return { valid: true, errors: [] };

  const errors = [];
  for (const rule of entityRules) {
    const value = data[rule.field];
    try {
      const result = await rule.validate(value, context);
      if (!result) {
        errors.push({ field: rule.field, message: rule.message, value });
      }
    } catch (e) {
      errors.push({ field: rule.field, message: rule.message, value });
    }
  }

  return { valid: errors.length === 0, errors };
}

async function getDataQualitySummary() {
  const [totalNodes, nodesWithoutZone, nodesWithoutReading, totalEdges, edgesWithDeletedNodes, duplicateScadaCodes] = await Promise.all([
    prisma.node.count({ where: { deletedAt: null } }),
    prisma.node.count({ where: { deletedAt: null, zoneId: null } }),
    prisma.node.count({ where: { deletedAt: null, reading: null } }),
    prisma.edge.count({ where: { deletedAt: null } }),
    prisma.$queryRaw`
      SELECT COUNT(*) as count FROM edges e
      LEFT JOIN nodes n1 ON e.from_node_id = n1.id AND n1.deleted_at IS NULL
      LEFT JOIN nodes n2 ON e.to_node_id = n2.id AND n2.deleted_at IS NULL
      WHERE e.deleted_at IS NULL AND (n1.id IS NULL OR n2.id IS NULL)
    `,
    prisma.$queryRaw`
      SELECT scada_code, COUNT(*) as count FROM nodes
      WHERE deleted_at IS NULL AND scada_code IS NOT NULL AND scada_code != ''
      GROUP BY scada_code HAVING COUNT(*) > 1
    `,
  ]);

  const edgesWithDeleted = Array.isArray(edgesWithDeletedNodes) ? Number(edgesWithDeletedNodes[0]?.count || 0) : 0;
  const dupScada = Array.isArray(duplicateScadaCodes) ? duplicateScadaCodes.length : 0;
  const issues = nodesWithoutZone + nodesWithoutReading + edgesWithDeleted + dupScada;
  const score = totalNodes > 0 ? Math.max(0, Math.round(((totalNodes - nodesWithoutZone - nodesWithoutReading) / totalNodes) * 100)) : 100;

  return {
    score,
    totalNodes,
    totalEdges,
    nodesWithoutZone,
    nodesWithoutReading,
    edgesWithDeletedNodes: edgesWithDeleted,
    duplicateScadaCodes: dupScada,
    duplicateScadaDetails: Array.isArray(duplicateScadaCodes) ? duplicateScadaCodes : [],
    issues,
  };
}

module.exports = { validateEntity, getDataQualitySummary, rules };
