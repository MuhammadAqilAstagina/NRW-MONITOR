import { seedMaster } from './seed.master.js';
import { seedUsers } from './seed.users.js';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const mode = process.argv[2] || 'all';

  console.log(`\n🚀 Running seed (mode: ${mode})\n`);

  try {
    if (mode === 'all' || mode === 'master') {
      await seedMaster();
      console.log('');
    }

    if (mode === 'all' || mode === 'master' || mode === 'users') {
      await seedUsers();
      console.log('');
    }

    const stats = await prisma.$transaction([
      prisma.zone.count(),
      prisma.nodeType.count(),
      prisma.meterType.count(),
      prisma.node.count(),
      prisma.edge.count(),
      prisma.reading.count(),
      prisma.annotation.count(),
      prisma.nrwCalculation.count(),
      prisma.user.count(),
      prisma.session.count(),
    ]);

    console.log('📊 Database summary:');
    console.log(`  Zones:           ${stats[0]}`);
    console.log(`  Node Types:      ${stats[1]}`);
    console.log(`  Meter Types:     ${stats[2]}`);
    console.log(`  Nodes:           ${stats[3]}`);
    console.log(`  Edges:           ${stats[4]}`);
    console.log(`  Readings:        ${stats[5]}`);
    console.log(`  Annotations:     ${stats[6]}`);
    console.log(`  NRW Calcs:       ${stats[7]}`);
    console.log(`  Users:           ${stats[8]}`);
    console.log(`  Sessions:        ${stats[9]}`);
    console.log('\n✅ Seed complete!\n');
  } catch (err) {
    console.error('❌ Seed failed:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

export default main;
