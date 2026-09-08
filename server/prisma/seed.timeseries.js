const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const INTERVAL_MS = 5 * 60 * 1000;
const DAYS = 30;

const HOURLY_PROFILE = [
  { start: 0, multiplier: 0.3 },
  { start: 6, multiplier: 1.0 },
  { start: 9, multiplier: 1.2 },
  { start: 12, multiplier: 1.0 },
  { start: 17, multiplier: 1.3 },
  { start: 20, multiplier: 0.8 },
  { start: 22, multiplier: 0.5 },
];

function getHourMultiplier(hour) {
  for (let i = HOURLY_PROFILE.length - 1; i >= 0; i--) {
    if (hour >= HOURLY_PROFILE[i].start) return HOURLY_PROFILE[i].multiplier;
  }
  return 0.3;
}

function simulateValue(base, hour, variation = 0.15) {
  const hourMult = getHourMultiplier(hour);
  const randomMult = 1 + (Math.random() - 0.5) * 2 * variation;
  return Math.round(base * hourMult * randomMult * 1000) / 1000;
}

function getQualityScore(flowRate, pressure) {
  if (flowRate > 0 && pressure > 0 && pressure < 10) return 'GOOD';
  if (flowRate === 0) return 'NO_FLOW';
  if (pressure > 8) return 'HIGH_PRESSURE';
  if (pressure < 0.5) return 'LOW_PRESSURE';
  return 'SUSPECT';
}

function getDayOfWeek(date) {
  return date.getDay();
}

function getWeekendMultiplier(date) {
  const dow = getDayOfWeek(date);
  return (dow === 0 || dow === 6) ? 0.85 : 1.0;
}

async function seedTimeseries() {
  console.log('📊 Seeding time-series data...');

  const sensors = await prisma.sensorDevice.findMany({
    where: { isActive: true },
    include: { node: true },
  });

  console.log(`  Found ${sensors.length} active sensors`);

  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - DAYS);
  const now = new Date();

  let totalLogs = 0;
  let totalHourlyAggs = 0;
  let totalDailyAggs = 0;

  for (const sensor of sensors) {
    const baseFlow = sensor.node.flowMeter || 5;
    const basePressure = 2.5 + Math.random() * 2;

    const logs = [];
    let cur = new Date(cutoff);

    while (cur < now) {
      const hour = cur.getHours();
      const weekendMult = getWeekendMultiplier(cur);
      const flowRate = Math.max(0, simulateValue(baseFlow, hour) * weekendMult);
      const pressure = Math.max(0, simulateValue(basePressure, hour, 0.1) * weekendMult);
      const battery = Math.max(10, 95 - (totalLogs % 200) * 0.15);
      const signal = -45 - Math.floor(Math.random() * 20);
      const quality = getQualityScore(flowRate, pressure);

      logs.push({
        sensorDeviceId: sensor.id,
        nodeId: sensor.nodeId,
        flowRate,
        pressure,
        temperature: 20 + Math.random() * 15,
        batteryLevel: Math.round(battery * 10) / 10,
        signalStrength: signal,
        quality,
        pumpStatus: flowRate > 0 ? 'ON' : 'OFF',
        valvePosition: flowRate > 0 ? 100 : 0,
        source: 'HTTP',
        rawPayload: {
          protocol: 'HTTP',
          version: '1.0',
          deviceId: sensor.deviceId,
          timestamp: cur.toISOString(),
        },
        recordedAt: new Date(cur),
      });

      cur = new Date(cur.getTime() + INTERVAL_MS);
      totalLogs++;
    }

    if (logs.length > 0) {
      await prisma.telemetryLog.createMany({ data: logs });
      console.log(`  ✅ ${sensor.deviceId}: ${logs.length} telemetry logs`);
    }

    const hourlyAggs = buildHourlyAggregates(sensor.nodeId, logs, 'HOURLY');
    if (hourlyAggs.length > 0) {
      await prisma.telemetryAggregate.createMany({ data: hourlyAggs, skipDuplicates: true });
      totalHourlyAggs += hourlyAggs.length;
    }

    const dailyAggs = buildDailyAggregates(sensor.nodeId, logs, 'DAILY');
    if (dailyAggs.length > 0) {
      await prisma.telemetryAggregate.createMany({ data: dailyAggs, skipDuplicates: true });
      totalDailyAggs += dailyAggs.length;
    }
  }

  console.log(`\n🎉 Time-series seed complete:`);
  console.log(`  📈 ${totalLogs} telemetry logs (${DAYS} days × 5-min intervals × ${sensors.length} sensors)`);
  console.log(`  📊 ${totalHourlyAggs} hourly aggregates`);
  console.log(`  📊 ${totalDailyAggs} daily aggregates`);
}

function buildHourlyAggregates(nodeId, logs, period) {
  const buckets = {};
  for (const log of logs) {
    const ts = new Date(log.recordedAt);
    const key = `${ts.getFullYear()}-${String(ts.getMonth()+1).padStart(2,'0')}-${String(ts.getDate()).padStart(2,'0')}T${String(ts.getHours()).padStart(2,'0')}:00:00`;
    if (!buckets[key]) buckets[key] = { logs: [], start: new Date(key), end: new Date(new Date(key).getTime() + 3600000) };
    buckets[key].logs.push(log);
  }

  return Object.values(buckets).map(b => ({
    nodeId,
    period,
    periodStart: b.start,
    periodEnd: b.end,
    avgFlowRate: avg(b.logs, 'flowRate'),
    minFlowRate: min(b.logs, 'flowRate'),
    maxFlowRate: max(b.logs, 'flowRate'),
    avgPressure: avg(b.logs, 'pressure'),
    minPressure: min(b.logs, 'pressure'),
    maxPressure: max(b.logs, 'pressure'),
    totalVolume: sum(b.logs, 'flowRate') * 0.0833,
    uptimePct: (b.logs.filter(l => l.flowRate > 0).length / b.logs.length) * 100,
    sampleCount: b.logs.length,
  }));
}

function buildDailyAggregates(nodeId, logs, period) {
  const buckets = {};
  for (const log of logs) {
    const ts = new Date(log.recordedAt);
    const key = `${ts.getFullYear()}-${String(ts.getMonth()+1).padStart(2,'0')}-${String(ts.getDate()).padStart(2,'0')}`;
    if (!buckets[key]) buckets[key] = { logs: [], start: new Date(`${key}T00:00:00`), end: new Date(`${key}T23:59:59`) };
    buckets[key].logs.push(log);
  }

  return Object.values(buckets).map(b => ({
    nodeId,
    period,
    periodStart: b.start,
    periodEnd: b.end,
    avgFlowRate: avg(b.logs, 'flowRate'),
    minFlowRate: min(b.logs, 'flowRate'),
    maxFlowRate: max(b.logs, 'flowRate'),
    avgPressure: avg(b.logs, 'pressure'),
    minPressure: min(b.logs, 'pressure'),
    maxPressure: max(b.logs, 'pressure'),
    totalVolume: sum(b.logs, 'flowRate') * 0.0833 * 12,
    uptimePct: (b.logs.filter(l => l.flowRate > 0).length / b.logs.length) * 100,
    sampleCount: b.logs.length,
  }));
}

function avg(arr, key) { const vals = arr.map(l => l[key]).filter(v => v != null); return vals.length ? Math.round((vals.reduce((a,b) => a+b, 0) / vals.length) * 1000) / 1000 : null; }
function min(arr, key) { const vals = arr.map(l => l[key]).filter(v => v != null); return vals.length ? Math.min(...vals) : null; }
function max(arr, key) { const vals = arr.map(l => l[key]).filter(v => v != null); return vals.length ? Math.max(...vals) : null; }
function sum(arr, key) { return arr.map(l => l[key] || 0).reduce((a,b) => a+b, 0); }

module.exports = { seedTimeseries };

if (require.main === module) {
  seedTimeseries()
    .then(() => prisma.$disconnect())
    .catch(async (e) => { console.error('❌ Timeseries seed failed:', e); await prisma.$disconnect(); process.exit(1); });
}
