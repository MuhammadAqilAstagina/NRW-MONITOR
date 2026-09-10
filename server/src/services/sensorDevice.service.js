const { sensorDevice: sensorDeviceRepository, audit: auditRepository } = require('../repositories');
const { NotFoundError, ValidationError, ConflictError } = require('../utils/errors');

async function getSensorDevices(nodeId) {
  if (nodeId) {
    return sensorDeviceRepository.findByNodeId(nodeId);
  }
  return sensorDeviceRepository.findAllActive();
}

async function getSensorDeviceById(id) {
  const device = await sensorDeviceRepository.findById(id);
  if (!device) throw new NotFoundError('SensorDevice', id);
  return device;
}

async function createSensorDevice({ deviceId, nodeId, sensorType, protocol, firmwareVersion, hardwareVersion, location, config }, actorId) {
  if (!deviceId) throw new ValidationError('deviceId required');
  if (!nodeId) throw new ValidationError('nodeId required');

  const existing = await sensorDeviceRepository.findByDeviceId(deviceId);
  if (existing) throw new ConflictError('Device ID already exists');

  const device = await sensorDeviceRepository.create({
    deviceId: String(deviceId),
    nodeId: Number(nodeId),
    sensorType: sensorType || 'FLOW_PRESSURE',
    protocol: protocol || 'HTTP',
    firmwareVersion: firmwareVersion || null,
    hardwareVersion: hardwareVersion || null,
    location: location || null,
    isActive: true,
    config: config || {},
  });

  await auditRepository.log({
    entityType: 'SensorDevice',
    entityId: String(device.id),
    action: 'CREATE',
    newData: { deviceId, nodeId, sensorType, protocol },
    actorId: String(actorId),
  });

  return device;
}

async function updateSensorDevice(id, { sensorType, protocol, firmwareVersion, hardwareVersion, location, isActive, config }, actorId) {
  id = Number(id);
  const existing = await sensorDeviceRepository.findById(id);
  if (!existing) throw new NotFoundError('SensorDevice', id);

  const data = {};
  if (sensorType !== undefined) data.sensorType = sensorType;
  if (protocol !== undefined) data.protocol = protocol;
  if (firmwareVersion !== undefined) data.firmwareVersion = firmwareVersion;
  if (hardwareVersion !== undefined) data.hardwareVersion = hardwareVersion;
  if (location !== undefined) data.location = location;
  if (isActive !== undefined) data.isActive = isActive;
  if (config !== undefined) data.config = config;

  const device = await sensorDeviceRepository.update(id, data);

  await auditRepository.log({
    entityType: 'SensorDevice',
    entityId: String(id),
    action: 'UPDATE',
    newData: data,
    actorId: String(actorId),
  });

  return device;
}

async function deleteSensorDevice(id, actorId) {
  id = Number(id);
  const existing = await sensorDeviceRepository.findById(id);
  if (!existing) throw new NotFoundError('SensorDevice', id);

  // Soft delete - set isActive to false
  await sensorDeviceRepository.update(id, { isActive: false });

  await auditRepository.log({
    entityType: 'SensorDevice',
    entityId: String(id),
    action: 'SOFT_DELETE',
    oldData: { deviceId: existing.deviceId, nodeId: existing.nodeId },
    actorId: String(actorId),
  });

  return { message: 'SensorDevice deactivated' };
}

module.exports = { getSensorDevices, getSensorDeviceById, createSensorDevice, updateSensorDevice, deleteSensorDevice };
