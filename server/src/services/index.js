const nodeService = require('./node.service');
const telemetryService = require('./telemetry.service');
const authService = require('./auth.service');
const readingService = require('./reading.service');
const zoneService = require('./zone.service');
const edgeService = require('./edge.service');
const annotationService = require('./annotation.service');
const nodeTypeService = require('./nodeType.service');
const meterTypeService = require('./meterType.service');
const calculationService = require('./calculation.service');
const nrwCalculationService = require('./nrwCalculation.service');
const sensorDeviceService = require('./sensorDevice.service');

module.exports = {
  node: nodeService,
  telemetry: telemetryService,
  auth: authService,
  reading: readingService,
  zone: zoneService,
  edge: edgeService,
  annotation: annotationService,
  nodeType: nodeTypeService,
  meterType: meterTypeService,
  calculation: calculationService,
  nrwCalculation: nrwCalculationService,
  sensorDevice: sensorDeviceService,
};
