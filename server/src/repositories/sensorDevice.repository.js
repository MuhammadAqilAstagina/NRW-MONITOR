const BaseRepository = require('./base.repository');

class SensorDeviceRepository extends BaseRepository {
  constructor() {
    super('sensorDevice');
  }

  async findByDeviceId(deviceId) {
    return this.model.findUnique({
      where: { deviceId: String(deviceId) },
      include: { node: true },
    });
  }

  async findByNodeId(nodeId) {
    return this.model.findMany({
      where: { nodeId: Number(nodeId) },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findAllActive() {
    return this.model.findMany({
      where: { isActive: true },
      include: { node: { select: { nodeId: true, name: true } } },
    });
  }
}

module.exports = new SensorDeviceRepository();
