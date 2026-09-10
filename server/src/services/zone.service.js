const { zone: zoneRepository, audit: auditRepository } = require('../repositories');
const prisma = require('../lib/prisma');
const { NotFoundError, ValidationError, ConflictError } = require('../utils/errors');

async function getZones() {
  return zoneRepository.findAllWithConfig();
}

async function getZoneById(id) {
  const zone = await zoneRepository.findByIdWithConfig(id);
  if (!zone) throw new NotFoundError('Zone', id);
  return zone;
}

async function createZone({ name, code, description, dmaConfig }, actorId) {
  if (!name) throw new ValidationError('name required');
  if (!code) throw new ValidationError('code required');

  const existing = await zoneRepository.findByCode(code);
  if (existing) throw new ConflictError('Zone code already exists');

  const zone = await zoneRepository.create({
    name,
    code: code.toUpperCase(),
    description: description || null,
    dmaConfig: dmaConfig ? {
      create: {
        targetNRW: dmaConfig.targetNRW ?? 25.0,
        minPressure: dmaConfig.minPressure ?? 1.0,
        maxPressure: dmaConfig.maxPressure ?? 6.0,
        operatingHoursStart: dmaConfig.operatingHoursStart ?? 6,
        operatingHoursEnd: dmaConfig.operatingHoursEnd ?? 22,
        alertFlowMin: dmaConfig.alertFlowMin ?? null,
        alertFlowMax: dmaConfig.alertFlowMax ?? null,
        alertPressureMin: dmaConfig.alertPressureMin ?? null,
        alertPressureMax: dmaConfig.alertPressureMax ?? null,
      }
    } : undefined,
  });

  await auditRepository.log({
    entityType: 'Zone',
    entityId: String(zone.id),
    action: 'CREATE',
    newData: { name, code, description, dmaConfig },
    actorId: String(actorId),
  });

  return zone;
}

async function updateZone(id, { name, code, description, dmaConfig }, actorId) {
  id = Number(id);
  const existing = await zoneRepository.findById(id);
  if (!existing) throw new NotFoundError('Zone', id);

  const data = {};
  if (name !== undefined) data.name = name;
  if (code !== undefined) {
    const existingCode = await zoneRepository.findByCode(code);
    if (existingCode && existingCode.id !== id) throw new ConflictError('Zone code already exists');
    data.code = code.toUpperCase();
  }
  if (description !== undefined) data.description = description;

  // Handle DmaConfig update or create
  if (dmaConfig !== undefined) {
    if (existing.dmaConfig) {
      // Update existing DmaConfig
      await prisma.dmaConfig.update({
        where: { zoneId: id },
        data: {
          targetNRW: dmaConfig.targetNRW ?? existing.dmaConfig.targetNRW,
          minPressure: dmaConfig.minPressure ?? existing.dmaConfig.minPressure,
          maxPressure: dmaConfig.maxPressure ?? existing.dmaConfig.maxPressure,
          operatingHoursStart: dmaConfig.operatingHoursStart ?? existing.dmaConfig.operatingHoursStart,
          operatingHoursEnd: dmaConfig.operatingHoursEnd ?? existing.dmaConfig.operatingHoursEnd,
          alertFlowMin: dmaConfig.alertFlowMin !== undefined ? dmaConfig.alertFlowMin : existing.dmaConfig.alertFlowMin,
          alertFlowMax: dmaConfig.alertFlowMax !== undefined ? dmaConfig.alertFlowMax : existing.dmaConfig.alertFlowMax,
          alertPressureMin: dmaConfig.alertPressureMin !== undefined ? dmaConfig.alertPressureMin : existing.dmaConfig.alertPressureMin,
          alertPressureMax: dmaConfig.alertPressureMax !== undefined ? dmaConfig.alertPressureMax : existing.dmaConfig.alertPressureMax,
        },
      });
    } else if (Object.keys(dmaConfig).length > 0) {
      // Create new DmaConfig
      await prisma.dmaConfig.create({
        data: {
          zoneId: id,
          targetNRW: dmaConfig.targetNRW ?? 25.0,
          minPressure: dmaConfig.minPressure ?? 1.0,
          maxPressure: dmaConfig.maxPressure ?? 6.0,
          operatingHoursStart: dmaConfig.operatingHoursStart ?? 6,
          operatingHoursEnd: dmaConfig.operatingHoursEnd ?? 22,
          alertFlowMin: dmaConfig.alertFlowMin ?? null,
          alertFlowMax: dmaConfig.alertFlowMax ?? null,
          alertPressureMin: dmaConfig.alertPressureMin ?? null,
          alertPressureMax: dmaConfig.alertPressureMax ?? null,
        },
      });
    }
  }

  const zone = await zoneRepository.update(id, data);

  await auditRepository.log({
    entityType: 'Zone',
    entityId: String(id),
    action: 'UPDATE',
    newData: data,
    actorId: String(actorId),
  });

  return zone;
}

async function deleteZone(id, actorId) {
  id = Number(id);
  const existing = await zoneRepository.findById(id);
  if (!existing) throw new NotFoundError('Zone', id);

  const nodesCount = await prisma.node.count({ where: { zoneId: id, deletedAt: null } });
  if (nodesCount > 0) {
    throw new ConflictError(`Cannot delete: ${nodesCount} nodes still assigned to this zone. Move them first.`);
  }

  await zoneRepository.softDelete(id);

  await auditRepository.log({
    entityType: 'Zone',
    entityId: String(id),
    action: 'SOFT_DELETE',
    oldData: { name: existing.name, code: existing.code },
    actorId: String(actorId),
  });

  return { message: 'Zone soft deleted' };
}

module.exports = { getZones, getZoneById, createZone, updateZone, deleteZone };
