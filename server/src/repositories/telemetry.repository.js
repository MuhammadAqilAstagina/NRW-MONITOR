const BaseRepository = require('./base.repository');
const prisma = require('../lib/prisma');
const { safeFloat } = require('../utils/formatters');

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
        flowRate: safeFloat(flowRate),
        pressure: safeFloat(pressure),
        temperature: safeFloat(temperature),
        batteryLevel: safeFloat(batteryLevel),
        signalStrength: safeFloat(signalStrength),
        quality: quality || 'GOOD',
        pumpStatus: pumpStatus || 'OFF',
        valvePosition: safeFloat(valvePosition),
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
      avgFlowRate: safeFloat(avgFlowRate),
      minFlowRate: safeFloat(minFlowRate),
      maxFlowRate: safeFloat(maxFlowRate),
      avgPressure: safeFloat(avgPressure),
      minPressure: safeFloat(minPressure),
      maxPressure: safeFloat(maxPressure),
      totalVolume: safeFloat(totalVolume),
      uptimePct: safeFloat(uptimePct),
      sampleCount: safeFloat(sampleCount) ?? 0,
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