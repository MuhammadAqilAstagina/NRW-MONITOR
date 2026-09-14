const prisma = require('../lib/prisma');

const HOURLY_RETENTION_DAYS = 90;
const DAILY_RETENTION_DAYS = 365 * 5;

async function aggregateHourly() {
  const now = new Date();
  if (now.getMinutes() !== 0) return;

  console.log('⏰ Running hourly aggregation...');

  const cutoff = new Date(now);
  cutoff.setMinutes(0, 0, 0);
  cutoff.setHours(cutoff.getHours() - 1);

  const intervalEnd = new Date(cutoff);
  intervalEnd.setHours(intervalEnd.getHours() + 1);

  const logsByNode = await prisma.telemetryLog.groupBy({
    by: ['nodeId'],
    where: {
      recordedAt: { gte: cutoff, lt: intervalEnd },
    },
    _avg: { flowRate: true, pressure: true },
    _min: { flowRate: true, pressure: true },
    _max: { flowRate: true, pressure: true },
    _count: true,
  });

  if (logsByNode.length === 0) {
    console.log('  ✅ No telemetry logs to aggregate');
    return;
  }

  const nodeIds = logsByNode.map((g) => g.nodeId);
  const zeroFlowCounts = await prisma.telemetryLog.groupBy({
    by: ['nodeId'],
    where: {
      nodeId: { in: nodeIds },
      recordedAt: { gte: cutoff, lt: intervalEnd },
      flowRate: { gt: 0 },
    },
    _count: true,
  });
  const zeroFlowMap = new Map(zeroFlowCounts.map((z) => [z.nodeId, z._count]));

  const upserts = logsByNode.map((agg) => {
    const sampleCount = agg._count;
    const avgFlow = agg._avg.flowRate;
    const avgPressure = agg._avg.pressure;
    const totalVolume = avgFlow ? avgFlow * 0.0833 : null;
    const uptimePct = sampleCount > 0 ? ((zeroFlowMap.get(agg.nodeId) || 0) / sampleCount) * 100 : 0;

    return prisma.telemetryAggregate.upsert({
      where: {
        nodeId_period_periodStart: {
          nodeId: agg.nodeId,
          period: 'HOURLY',
          periodStart: cutoff,
        },
      },
      update: {
        avgFlowRate: avgFlow,
        minFlowRate: agg._min.flowRate,
        maxFlowRate: agg._max.flowRate,
        avgPressure: avgPressure,
        minPressure: agg._min.pressure,
        maxPressure: agg._max.pressure,
        totalVolume,
        uptimePct,
        sampleCount,
      },
      create: {
        nodeId: agg.nodeId,
        period: 'HOURLY',
        periodStart: cutoff,
        periodEnd: intervalEnd,
        avgFlowRate: avgFlow,
        minFlowRate: agg._min.flowRate,
        maxFlowRate: agg._max.flowRate,
        avgPressure: avgPressure,
        minPressure: agg._min.pressure,
        maxPressure: agg._max.pressure,
        totalVolume,
        uptimePct,
        sampleCount,
      },
    });
  });

  await Promise.all(upserts);
  console.log(`  ✅ ${upserts.length} hourly aggregates updated`);
}

async function aggregateDaily() {
  const now = new Date();
  if (now.getHours() !== 1 || now.getMinutes() !== 0) return;

  console.log('📅 Running daily aggregation...');

  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  yesterday.setHours(0, 0, 0, 0);

  const intervalEnd = new Date(yesterday);
  intervalEnd.setDate(intervalEnd.getDate() + 1);

  const hourlyByNode = await prisma.telemetryAggregate.groupBy({
    by: ['nodeId'],
    where: {
      period: 'HOURLY',
      periodStart: { gte: yesterday, lt: intervalEnd },
    },
    _avg: { avgFlowRate: true, avgPressure: true },
    _min: { minFlowRate: true, minPressure: true },
    _max: { maxFlowRate: true, maxPressure: true },
    _sum: { totalVolume: true, sampleCount: true, uptimePct: true },
    _count: true,
  });

  if (hourlyByNode.length === 0) {
    console.log('  ✅ No hourly aggregates to roll up');
    return;
  }

  const upserts = hourlyByNode.map((agg) => {
    const sampleCount = agg._sum.sampleCount || 0;
    const uptimePct = agg._count > 0 ? (agg._sum.uptimePct || 0) / agg._count : 0;

    return prisma.telemetryAggregate.upsert({
      where: {
        nodeId_period_periodStart: {
          nodeId: agg.nodeId,
          period: 'DAILY',
          periodStart: yesterday,
        },
      },
      update: {
        avgFlowRate: agg._avg.avgFlowRate,
        minFlowRate: agg._min.minFlowRate,
        maxFlowRate: agg._max.maxFlowRate,
        avgPressure: agg._avg.avgPressure,
        minPressure: agg._min.minPressure,
        maxPressure: agg._max.maxPressure,
        totalVolume: agg._sum.totalVolume,
        uptimePct,
        sampleCount,
      },
      create: {
        nodeId: agg.nodeId,
        period: 'DAILY',
        periodStart: yesterday,
        periodEnd: intervalEnd,
        avgFlowRate: agg._avg.avgFlowRate,
        minFlowRate: agg._min.minFlowRate,
        maxFlowRate: agg._max.maxFlowRate,
        avgPressure: agg._avg.avgPressure,
        minPressure: agg._min.minPressure,
        maxPressure: agg._max.maxPressure,
        totalVolume: agg._sum.totalVolume,
        uptimePct,
        sampleCount,
      },
    });
  });

  await Promise.all(upserts);
  console.log(`  ✅ ${upserts.length} daily aggregates updated`);
}

async function cleanupRetention() {
  const hourlyCutoff = new Date();
  hourlyCutoff.setDate(hourlyCutoff.getDate() - HOURLY_RETENTION_DAYS);

  const dailyCutoff = new Date();
  dailyCutoff.setDate(dailyCutoff.getDate() - DAILY_RETENTION_DAYS);

  const [hourlyDel, dailyDel, rawDel] = await prisma.$transaction([
    prisma.telemetryAggregate.deleteMany({
      where: { period: 'HOURLY', periodStart: { lt: hourlyCutoff } },
    }),
    prisma.telemetryAggregate.deleteMany({
      where: { period: 'DAILY', periodStart: { lt: dailyCutoff } },
    }),
    prisma.telemetryLog.deleteMany({
      where: { recordedAt: { lt: hourlyCutoff } },
    }),
  ]);

  if (rawDel.count + hourlyDel.count + dailyDel.count > 0) {
    console.log(`🗑️  Retention: ${rawDel.count} raw, ${hourlyDel.count} hourly, ${dailyDel.count} daily deleted`);
  }
}

async function cleanupSessions() {
  try {
    const result = await prisma.session.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    });
    if (result.count > 0) {
      console.log(`  🧹 Cleaned ${result.count} expired sessions`);
    }
  } catch (err) {
    console.error('❌ Session cleanup error:', err.message);
  }
}

async function runWorker() {
  console.log('🔄 Cron worker started (1-min interval)');
  console.log(`  📅 Hourly aggregation: every hour at :00`);
  console.log(`  📅 Daily aggregation: every day at 01:00`);
  console.log(`  🗑️  Retention cleanup: raw=${HOURLY_RETENTION_DAYS}d, daily=${DAILY_RETENTION_DAYS}d`);
  console.log(`  📡 Telemetry: via MQTT (external)`);
  console.log('');

  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      await aggregateHourly();
      await aggregateDaily();
      await cleanupRetention();
      await cleanupSessions();
    } catch (err) {
      console.error('❌ Worker error:', err);
    } finally {
      running = false;
    }
  };

  setInterval(tick, 60 * 1000);

  try {
    await aggregateHourly();
    await cleanupRetention();
    await cleanupSessions();
  } catch (err) {
    console.error('❌ Initial worker error:', err);
  }
}

module.exports = { aggregateHourly, aggregateDaily, cleanupRetention, runWorker };

if (require.main === module) {
  const cmd = process.argv[2];
  if (cmd === 'aggregate-hourly') aggregateHourly().then(() => prisma.$disconnect());
  else if (cmd === 'aggregate-daily') aggregateDaily().then(() => prisma.$disconnect());
  else if (cmd === 'cleanup') cleanupRetention().then(() => prisma.$disconnect());
  else runWorker();
}
