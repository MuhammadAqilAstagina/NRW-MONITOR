const { seedMaster } = require('./seed.master');
const { seedTimeseries } = require('./seed.timeseries');
const { seedUsers } = require('./seed.users');
const { PrismaClient } = require('@prisma/client');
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

    if (mode === 'all' || mode === 'timeseries') {
      await seedTimeseries();
      console.log('');
    }

    const stats = await prisma.$transaction([
      prisma.zone.count(),
      prisma.nodeType.count(),
      prisma.meterType.count(),
      prisma.node.count(),
      prisma.edge.count(),
      prisma.sensorDevice.count(),
      prisma.telemetryLog.count(),
      prisma.telemetryAggregate.count(),
      prisma.apiToken.count(),
      prisma.manualReading.count(),
    ]);

    console.log('📊 Database summary:');
    console.log(`  Zones:           ${stats[0]}`);
    console.log(`  Node Types:      ${stats[1]}`);
    console.log(`  Meter Types:     ${stats[2]}`);
    console.log(`  Nodes:           ${stats[3]}`);
    console.log(`  Edges:           ${stats[4]}`);
    console.log(`  Sensor Devices:  ${stats[5]}`);
    console.log(`  Telemetry Logs:  ${stats[6]}`);
    console.log(`  Aggregates:      ${stats[7]}`);
    console.log(`  API Tokens:      ${stats[8]}`);
    console.log(`  Manual Readings: ${stats[9]}`);
    console.log('\n✅ Seed complete!\n');
  } catch (err) {
    console.error('❌ Seed failed:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
