const { node: nodeRepository, zone: zoneRepository } = require('../repositories');

function checkThresholdAlerts(value, min, max, label, unit) {
  const alerts = [];
  if (value == null) return alerts;
  if (min != null && value < min) {
    alerts.push({ type: `${label}_LOW`, severity: label === 'FLOW' ? 'warning' : 'critical', message: `${label} ${value.toFixed(2)} ${unit} below min ${min} ${unit}`, value, threshold: min });
  }
  if (max != null && value > max) {
    alerts.push({ type: `${label}_HIGH`, severity: label === 'FLOW' ? 'warning' : 'critical', message: `${label} ${value.toFixed(2)} ${unit} above max ${max} ${unit}`, value, threshold: max });
  }
  return alerts;
}

function checkNodeAlerts(node, dma) {
  const alerts = [];
  alerts.push(...checkThresholdAlerts(node.currentFlowRate, dma.alertFlowMin, dma.alertFlowMax, 'FLOW', 'L/s'));
  alerts.push(...checkThresholdAlerts(node.currentPressure, dma.alertPressureMin, dma.alertPressureMax, 'PRESSURE', 'bar'));
  if (node.pumpStatus === 'OFFLINE' || node.pumpStatus === 'ERROR') {
    alerts.push({ type: 'PUMP_OFFLINE', severity: 'critical' });
  }
  return alerts;
}

async function evaluateThresholds(nodeId, { flowRate, pressure }) {
  const node = await nodeRepository.findById(nodeId);
  if (!node || !node.zoneId) return [];

  const zone = await zoneRepository.findByIdWithConfig(node.zoneId);
  if (!zone?.dmaConfig) return [];

  const dma = zone.dmaConfig;
  return [
    ...checkThresholdAlerts(flowRate, dma.alertFlowMin, dma.alertFlowMax, 'FLOW', 'L/s'),
    ...checkThresholdAlerts(pressure, dma.alertPressureMin, dma.alertPressureMax, 'PRESSURE', 'bar'),
  ];
}

async function getZoneThresholdStatus(zoneId) {
  const zone = await zoneRepository.findByIdWithConfig(zoneId);
  if (!zone?.dmaConfig) return { configured: false, nodes: [] };

  const dma = zone.dmaConfig;
  const nodes = await nodeRepository.findMany({
    where: { zoneId: Number(zoneId), deletedAt: null, isActive: true },
    select: { id: true, nodeId: true, name: true, currentFlowRate: true, currentPressure: true, pumpStatus: true },
  });

  const nodesWithAlerts = nodes.map((node) => {
    const alerts = checkNodeAlerts(node, dma);
    return { ...node, alerts, hasAlert: alerts.length > 0 };
  });

  return {
    configured: true,
    targetNRW: dma.targetNRW,
    minPressure: dma.minPressure,
    maxPressure: dma.maxPressure,
    alertFlowMin: dma.alertFlowMin,
    alertFlowMax: dma.alertFlowMax,
    alertPressureMin: dma.alertPressureMin,
    alertPressureMax: dma.alertPressureMax,
    totalNodes: nodesWithAlerts.length,
    nodesWithAlerts: nodesWithAlerts.filter((n) => n.hasAlert).length,
    nodes: nodesWithAlerts,
  };
}

module.exports = { evaluateThresholds, getZoneThresholdStatus };
