export async function calculateTotals(prisma, zoneId) {
  const where = { deletedAt: null };
  if (zoneId) where.zoneId = Number.parseInt(zoneId, 10);

  const nodes = await prisma.node.findMany({
    where,
    select: {
      id: true,
      typeId: true,
      type: { select: { name: true } },
      reading: { select: { produksi: true, distribusi: true, billed: true, pemakaian: true } },
    },
  });

  let edgeCount = 0;
  if (nodes.length > 0) {
    const nodeIds = nodes.map((n) => n.id);
    edgeCount = await prisma.edge.count({
      where: {
        deletedAt: null,
        AND: [
          { fromNodeId: { in: nodeIds } },
          { toNodeId: { in: nodeIds } },
        ],
      },
    });
  }

  const totals = {
    produksi: 0,
    distribusi: 0,
    billed: 0,
    pemakaian: 0,
    rasio: 0,
    breakdown: {
      produksiMinDistribusi: 0,
      distribusiMinPemakaian: 0,
      produksiMinPemakaian: 0,
    },
    nodeCount: nodes.length,
    edgeCount,
    perType: {},
  };

  for (const node of nodes) {
    if (!node.reading) continue;

    totals.produksi += node.reading.produksi || 0;
    totals.distribusi += node.reading.distribusi || 0;
    totals.billed += node.reading.billed || 0;
    totals.pemakaian += node.reading.pemakaian || 0;

    const typeName = node.type.name;
    if (!totals.perType[typeName]) {
      totals.perType[typeName] = { count: 0, produksi: 0, distribusi: 0, billed: 0, pemakaian: 0 };
    }
    totals.perType[typeName].count++;
    totals.perType[typeName].produksi += node.reading.produksi || 0;
    totals.perType[typeName].distribusi += node.reading.distribusi || 0;
    totals.perType[typeName].billed += node.reading.billed || 0;
    totals.perType[typeName].pemakaian += node.reading.pemakaian || 0;
  }

  totals.breakdown.produksiMinDistribusi = totals.produksi - totals.distribusi;
  totals.breakdown.distribusiMinPemakaian = totals.distribusi - totals.pemakaian;
  totals.breakdown.produksiMinPemakaian = totals.produksi - totals.pemakaian;

  totals.rasio = totals.produksi > 0
    ? ((totals.produksi - totals.pemakaian) / totals.produksi * 100)
    : 0;

  return totals;
}
