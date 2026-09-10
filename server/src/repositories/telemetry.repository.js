const BaseRepository = require('./base.repository');
const prisma = require('../lib/prisma');

const numOrNull = (v) => v !== undefined ? Number(v) : null;

class TelemetryRepository extends BaseRepository {
  constructor() {
    super('telemetryLog');
  }

  async createLog(data) {
    const { nodeId, sensorDeviceId, flowRate, pressure, temperature, batteryLevel, signalStrength, quality, pumpStatus, valvePosition, source, rawPayload } = data;
    return this.model.create({
      data: {
        node: { connect: { id: Number(nodeId) } },
        sensorDevice: { connect: { id: Number(sensorDeviceId) } },
        flowRate: numOrNull(flowRate),
        pressure: numOrNull(pressure),
        temperature: numOrNull(temperature),
        batteryLevel: numOrNull(batteryLevel),
        signalStrength: numOrNull(signalStrength),
        quality: quality || 'GOOD',
        pumpStatus: pumpStatus || 'OFF',
        valvePosition: numOrNull(valvePosition),
        source: source || 'HTTP',
        rawPayload: rawPayload || null,
        recordedAt: new Date(),
      },
    });
  }

  async findLatestByNode(nodeId, limit = 1) {
    return this.model.findMany({
      where: { nodeId: Number(nodeId) },
      orderBy: { recordedAt: 'desc' },
      take: limit,
    });
  }

  async findHistoryByNode(nodeId, options = {}) {
    const { limit = 100, startDate, endDate, orderBy = 'desc' } = options;
    const where = { nodeId: Number(nodeId) };
    
    if (startDate || endDate) {
      where.recordedAt = {};
      if (startDate) where.recordedAt.gte = new Date(startDate);
      if (endDate) where.recordedAt.lte = new Date(endDate);
    }

    return this.model.findMany({
      where,
      orderBy: { recordedAt: orderBy },
      take: Math.min(limit, 500),
    });
  }

  async findAggregatesByNode(nodeId, period, options = {}) {
    const { startDate, endDate, limit } = options;
    const where = {
      nodeId: Number(nodeId),
      period: String(period),
    };

    if (startDate || endDate) {
      where.periodStart = {};
      if (startDate) where.periodStart.gte = new Date(startDate);
      if (endDate) where.periodStart.lte = new Date(endDate);
    }

    return prisma.telemetryAggregate.findMany({
      where,
      orderBy: { periodStart: 'desc' },
      take: limit,
    });
  }

  async upsertAggregate(data) {
    const { nodeId, period, periodStart, periodEnd, avgFlowRate, minFlowRate, maxFlowRate, avgPressure, minPressure, maxPressure, totalVolume, uptimePct, sampleCount } = data;
    
    const aggregateData = {
      avgFlowRate: numOrNull(avgFlowRate),
      minFlowRate: numOrNull(minFlowRate),
      maxFlowRate: numOrNull(maxFlowRate),
      avgPressure: numOrNull(avgPressure),
      minPressure: numOrNull(minPressure),
      maxPressure: numOrNull(maxPressure),
      totalVolume: numOrNull(totalVolume),
      uptimePct: numOrNull(uptimePct),
      sampleCount: numOrNull(sampleCount) ?? 0,
    };

    return prisma.telemetryAggregate.upsert({
      where: {
        nodeId_period_periodStart: {
          nodeId: Number(nodeId),
          period: String(period),
          periodStart: new Date(periodStart),
        },
      },
      update: aggregateData,
      create: {
        nodeId: Number(nodeId),
        period: String(period),
        periodStart: new Date(periodStart),
        periodEnd: new Date(periodEnd),
        ...aggregateData,
      },
    });
  }
}

module.exports = new TelemetryRepository();