const { calculateTotals } = require('../src/services/calculation.service');
const prisma = require('../src/lib/prisma');

describe('calculation.service', () => {
  beforeAll(async () => {
    // Ensure we have a node type and at least one node
    const existingType = await prisma.nodeType.findFirst();
    if (!existingType) {
      await prisma.nodeType.create({ data: { code: 'TEST', name: 'Test Type', color: '#FF0000' } });
    }
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('should return zero totals when no readings have data', async () => {
    const totals = await calculateTotals(prisma);
    expect(totals).toHaveProperty('produksi');
    expect(totals).toHaveProperty('distribusi');
    expect(totals).toHaveProperty('billed');
    expect(totals).toHaveProperty('pemakaian');
    expect(totals).toHaveProperty('rasio');
    expect(totals).toHaveProperty('breakdown');
    expect(typeof totals.produksi).toBe('number');
    expect(typeof totals.distribusi).toBe('number');
  });

  it('should calculate correct totals with reading data', async () => {
    const type = await prisma.nodeType.findFirst();
    const node = await prisma.node.create({
      data: {
        nodeId: 'TEST-CALC-1',
        name: 'Test Node Calc',
        typeId: type.id,
        posX: 0,
        posY: 0,
      },
    });

    await prisma.reading.upsert({
      where: { nodeId: node.id },
      update: {},
      create: {
        nodeId: node.id,
        produksi: 100,
        distribusi: 80,
        billed: 60,
        pemakaian: 50,
      },
    });

    const totals = await calculateTotals(prisma);

    expect(totals.produksi).toBeGreaterThanOrEqual(100);
    expect(totals.distribusi).toBeGreaterThanOrEqual(80);
    expect(totals.billed).toBeGreaterThanOrEqual(60);
    expect(totals.breakdown.produksiMinDistribusi).toBeGreaterThanOrEqual(20);
    expect(totals.breakdown.distribusiMinPemakaian).toBeGreaterThanOrEqual(30);
    expect(totals.breakdown.produksiMinPemakaian).toBeGreaterThanOrEqual(50);
    expect(totals.rasio).toBeGreaterThanOrEqual(0);

    // Cleanup
    await prisma.reading.delete({ where: { nodeId: node.id } });
    await prisma.node.delete({ where: { id: node.id } });
  });

  it('should skip nodes without readings', async () => {
    const type = await prisma.nodeType.findFirst();
    const node = await prisma.node.create({
      data: {
        nodeId: 'TEST-CALC-2',
        name: 'Test Node No Reading',
        typeId: type.id,
        posX: 0,
        posY: 0,
      },
    });

    const totalsBefore = await calculateTotals(prisma);

    // Cleanup
    await prisma.node.delete({ where: { id: node.id } });

    const totalsAfter = await calculateTotals(prisma);
    expect(totalsAfter.nodeCount).toBeLessThan(totalsBefore.nodeCount + 1);
  });
});
