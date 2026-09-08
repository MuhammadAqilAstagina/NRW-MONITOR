const { node: nodeRepository, zone: zoneRepository } = require('../repositories');

async function evaluateThresholds(nodeId, { flowRate, pressure }) {
  const node = await nodeRepository.findById(nodeId);
  if (!node || !node.zoneId) return [];

  const zone = await zoneRepository.findByIdWithConfig(node.zoneId);
  if (!zone?.dmaConfig) return [];

  const dma = zone.dmaConfig;
  const alerts = [];

  if (flowRate != null) {
    if (dma.alertFlowMin != null && flowRate < dma.alertFlowMin) {
      alerts.push({ type: 'FLOW_LOW', severity: 'warning', message: `Flow ${flowRate.toFixed(2)} L/s below min ${dma.alertFlowMin} L/s`, value: flowRate, threshold: dma.alertFlowMin });
    }
    if (dma.alertFlowMax != null && flowRate > dma.alertFlowMax) {
      alerts.push({ type: 'FLOW_HIGH', severity: 'warning', message: `Flow ${flowRate.toFixed(2)} L/s above max ${dma.alertFlowMax} L/s`, value: flowRate, threshold: dma.alertFlowMax });
    }
  }

  if (pressure != null) {
    if (dma.alertPressureMin != null && pressure < dma.alertPressureMin) {
      alerts.push({ type: 'PRESSURE_LOW', severity: 'critical', message: `Pressure ${pressure.toFixed(2)} bar below min ${dma.alertPressureMin} bar`, value: pressure, threshold: dma.alertPressureMin });
    }
    if (dma.alertPressureMax != null && pressure > dma.alertPressureMax) {
      alerts.push({ type: 'PRESSURE_HIGH', severity: 'critical', message: `Pressure ${pressure.toFixed(2)} bar above max ${dma.alertPressureMax} bar`, value: pressure, threshold: dma.alertPressureMax });
    }
  }

  return alerts;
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
    const alerts = [];
    if (node.currentFlowRate != null) {
      if (dma.alertFlowMin != null && node.currentFlowRate < dma.alertFlowMin) alerts.push({ type: 'FLOW_LOW', severity: 'warning' });
      if (dma.alertFlowMax != null && node.currentFlowRate > dma.alertFlowMax) alerts.push({ type: 'FLOW_HIGH', severity: 'warning' });
    }
    if (node.currentPressure != null) {
      if (dma.alertPressureMin != null && node.currentPressure < dma.alertPressureMin) alerts.push({ type: 'PRESSURE_LOW', severity: 'critical' });
      if (dma.alertPressureMax != null && node.currentPressure > dma.alertPressureMax) alerts.push({ type: 'PRESSURE_HIGH', severity: 'critical' });
    }
    if (node.pumpStatus === 'OFFLINE' || node.pumpStatus === 'ERROR') {
      alerts.push({ type: 'PUMP_OFFLINE', severity: 'critical' });
    }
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
