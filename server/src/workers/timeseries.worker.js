const prisma = require('../lib/prisma');

const { telemetry: telemetryService } = require('../services');
const { evaluateThresholds } = require('../services/threshold.service');

const HOURLY_RETENTION_DAYS = 90;
const DAILY_RETENTION_DAYS = 365 * 5;

const DEVICE_PROFILES = {
  HULU: { baseFlow: { min: 50, max: 100 }, variance: 0.05, pressureBase: 4.5, offlineProb: 0.001 },
  PIPA: { baseFlow: { min: 30, max: 80 }, variance: 0.15, pressureBase: 3.5, offlineProb: 0.005 },
  HILIR: { baseFlow: { min: 10, max: 60 }, variance: 0.25, pressureBase: 2.5, offlineProb: 0.01 },
};

function getProfileForNode(node) {
  const code = (node.nodeId || '').toUpperCase();
  if (code.includes('SRC') || code.includes('INTAKE') || code.includes('MATA') || code.includes('AIR')) return 'HULU';
  if (code.includes('TANK') || code.includes('TANGKI') || code.includes('DMA') || code.includes('RES')) return 'HILIR';
  return 'PIPA';
}

function generateTelemetry(node, profile) {
  const now = new Date();
  const hour = now.getHours() + now.getMinutes() / 60;
  const dailyFactor = 0.7 + 0.3 * Math.sin((hour - 6) * Math.PI / 12);

  const baseFlow = profile.baseFlow.min + Math.random() * (profile.baseFlow.max - profile.baseFlow.min);
  const flowRate = baseFlow * dailyFactor * (1 + (Math.random() - 0.5) * 2 * profile.variance);

  const pressure = profile.pressureBase - (flowRate / profile.baseFlow.max) * 1.5 + (Math.random() - 0.5) * 0.3;

  const rand = Math.random();
  let pumpStatus = 'ON';
  if (rand < profile.offlineProb) pumpStatus = 'OFFLINE';
  else if (rand < profile.offlineProb * 2) pumpStatus = 'ERROR';

  return {
    nodeIdCode: node.nodeId,
    flowRate: Math.max(0, Number(flowRate.toFixed(2))),
    pressure: Math.max(0.5, Number(pressure.toFixed(2))),
    pumpStatus,
    temperature: 20 + Math.random() * 15,
    batteryLevel: 95 - Math.random() * 20,
    signalStrength: -45 - Math.floor(Math.random() * 20),
    quality: 'GOOD',
    valvePosition: flowRate > 0 ? 100 : 0,
    source: 'WORKER',
    rawPayload: { timestamp: now.toISOString(), profile: profile.name || 'UNKNOWN' },
  };
}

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

async function ingestSimulationTick() {
  try {
    const nodes = await prisma.node.findMany({
      where: { sensorDevices: { some: { isActive: true } }, is_locked: false },
      select: { id: true, nodeId: true, zoneId: true },
    });

    if (nodes.length === 0) return { count: 0 };

    const logs = [];
    const nodeUpdates = [];

    for (const node of nodes) {
      const profileKey = getProfileForNode(node);
      const profile = DEVICE_PROFILES[profileKey];
      if (!profile) continue;

      const telemetry = generateTelemetry(node, profile);
      const sensorDevice = await prisma.sensorDevice.findFirst({
        where: { nodeId: node.id, isActive: true },
        select: { id: true },
      });

      logs.push({
        nodeId: node.id,
        sensorDeviceId: sensorDevice?.id || null,
        flowRate: telemetry.flowRate,
        pressure: telemetry.pressure,
        temperature: telemetry.temperature,
        batteryLevel: telemetry.batteryLevel,
        signalStrength: telemetry.signalStrength,
        quality: telemetry.quality,
        valvePosition: telemetry.valvePosition,
        source: telemetry.source,
        rawPayload: telemetry.rawPayload,
        recordedAt: new Date(),
      });

      if (telemetry.pumpStatus !== 'ON') {
        nodeUpdates.push(
          prisma.node.update({
            where: { id: node.id },
            data: { pumpStatus: telemetry.pumpStatus },
          })
        );
      }
    }

    if (logs.length > 0) {
      await prisma.telemetryLog.createMany({ data: logs, skipDuplicates: true });
    }
    if (nodeUpdates.length > 0) {
      await Promise.all(nodeUpdates);
    }

    const alertsByNode = {};
    for (const log of logs) {
      const alerts = await evaluateThresholds(log.nodeId, { flowRate: log.flowRate, pressure: log.pressure });
      if (alerts.length > 0) {
        alertsByNode[log.nodeId] = alerts;
      }
    }

    return { count: logs.length, alertsByNode };
  } catch (err) {
    console.error('❌ Simulation tick error:', err);
    return { count: 0, error: err.message };
  }
}

async function runWorker() {
  const simulationEnabled = process.env.SIMULATION_ENABLED === 'true';
  
  console.log('🔄 Cron worker started (1-min interval)');
  console.log(`  📅 Hourly aggregation: every hour at :00`);
  console.log(`  📅 Daily aggregation: every day at 01:00`);
  console.log(`  🗑️  Retention cleanup: raw=${HOURLY_RETENTION_DAYS}d, daily=${DAILY_RETENTION_DAYS}d`);
  console.log(`  🎮 Simulation tick: ${simulationEnabled ? 'ENABLED (every 1 minute)' : 'DISABLED (use external simulator)'}`);
  console.log('');

  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      // Only run simulation if SIMULATION_ENABLED=true
      if (simulationEnabled) {
        await ingestSimulationTick();
      }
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
    // Only run simulation on startup if SIMULATION_ENABLED=true
    if (simulationEnabled) {
      await ingestSimulationTick();
    }
    await aggregateHourly();
    await cleanupRetention();
    await cleanupSessions();
  } catch (err) {
    console.error('❌ Initial worker error:', err);
  }
}

module.exports = { aggregateHourly, aggregateDaily, cleanupRetention, ingestSimulationTick, runWorker };

if (require.main === module) {
  const cmd = process.argv[2];
  if (cmd === 'aggregate-hourly') aggregateHourly().then(() => prisma.$disconnect());
  else if (cmd === 'aggregate-daily') aggregateDaily().then(() => prisma.$disconnect());
  else if (cmd === 'cleanup') cleanupRetention().then(() => prisma.$disconnect());
  else if (cmd === 'simulate') ingestSimulationTick().then(() => prisma.$disconnect());
  else runWorker();
}
