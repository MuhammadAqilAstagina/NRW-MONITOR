const nodeRepository = require('./node.repository');
const zoneRepository = require('./zone.repository');
const edgeRepository = require('./edge.repository');
const readingRepository = require('./reading.repository');
const telemetryRepository = require('./telemetry.repository');
const userRepository = require('./user.repository');
const auditRepository = require('./audit.repository');
const nrwCalculationRepository = require('./nrwCalculation.repository');
const sensorDeviceRepository = require('./sensorDevice.repository');

module.exports = {
  node: nodeRepository,
  zone: zoneRepository,
  edge: edgeRepository,
  reading: readingRepository,
  telemetry: telemetryRepository,
  user: userRepository,
  audit: auditRepository,
  nrwCalculation: nrwCalculationRepository,
  sensorDevice: sensorDeviceRepository,
};