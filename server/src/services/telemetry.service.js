const { telemetry: telemetryRepository, node: nodeRepository } = require('../repositories');
const { NotFoundError, ValidationError } = require('../utils/errors');
const { evaluateThresholds } = require('./threshold.service');

async function ingestTelemetry(data) {
  const { nodeIdCode, flowRate, pressure, pumpStatus, temperature, batteryLevel, signalStrength, quality, valvePosition, source = 'HTTP', rawPayload } = data;

  const node = await nodeRepository.findByNodeId(nodeIdCode, {
    include: { sensorDevices: { where: { isActive: true } }, zone: { include: { dmaConfig: true } } },
  });
  if (!node) throw new NotFoundError('Node', nodeIdCode);

  // Validate sensor devices - must have at least one active sensor
  const activeSensors = node.sensorDevices || [];
  if (activeSensors.length === 0) {
    throw new ValidationError(`Node '${nodeIdCode}' has no active sensor devices. Please register a sensor device first.`);
  }

  // Use the first active sensor device
  const sensorDeviceId = activeSensors[0].id;

  const log = await telemetryRepository.createLog({
    nodeId: node.id,
    sensorDeviceId,
    flowRate: flowRate !== undefined ? Number(flowRate) : null,
    pressure: pressure !== undefined ? Number(pressure) : null,
    temperature: temperature !== undefined ? Number(temperature) : null,
    batteryLevel: batteryLevel !== undefined ? Number(batteryLevel) : null,
    signalStrength: signalStrength !== undefined ? Number(signalStrength) : null,
    quality: quality || 'GOOD',
    pumpStatus: pumpStatus || 'OFF',
    valvePosition: valvePosition !== undefined ? Number(valvePosition) : null,
    source,
    rawPayload: rawPayload || null,
  });

  let nodeUpdated = false;
  if (!node.is_locked) {
    await nodeRepository.updateTelemetry(node.id, {
      flowRate: log.flowRate,
      pressure: log.pressure,
      pumpStatus: log.pumpStatus,
    });
    nodeUpdated = true;
  }

  const alerts = await evaluateThresholds(node.id, { flowRate: log.flowRate, pressure: log.pressure });

  return { log, nodeUpdated, locked: node.is_locked, alerts };
}

async function getTelemetryHistory(nodeIdCode, options = {}) {
  const { limit = 100, startDate, endDate } = options;
  const node = await nodeRepository.findByNodeId(nodeIdCode);
  if (!node) throw new NotFoundError('Node', nodeIdCode);

  return telemetryRepository.findHistoryByNode(node.id, { limit, startDate, endDate });
}

async function getTelemetryAggregates(nodeIdCode, period, options = {}) {
  const { startDate, endDate, limit } = options;
  const node = await nodeRepository.findByNodeId(nodeIdCode);
  if (!node) throw new NotFoundError('Node', nodeIdCode);

  return telemetryRepository.findAggregatesByNode(node.id, period, { startDate, endDate, limit });
}

async function getLatestTelemetry(nodeIdCode) {
  const node = await nodeRepository.findByNodeId(nodeIdCode);
  if (!node) throw new NotFoundError('Node', nodeIdCode);

  return telemetryRepository.findLatestByNode(node.id, 1);
}

module.exports = {
  ingestTelemetry,
  getTelemetryHistory,
  getTelemetryAggregates,
  getLatestTelemetry,
};
