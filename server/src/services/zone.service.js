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

async function createZone({ name, code, description }, actorId) {
  if (!name) throw new ValidationError('name required');
  if (!code) throw new ValidationError('code required');

  const existing = await zoneRepository.findByCode(code);
  if (existing) throw new ConflictError('Zone code already exists');

  const zone = await zoneRepository.create({
    name,
    code: code.toUpperCase(),
    description: description || null,
  });

  await auditRepository.log({
    entityType: 'Zone',
    entityId: String(zone.id),
    action: 'CREATE',
    newData: { name, code, description },
    actorId: String(actorId),
  });

  return zone;
}

async function updateZone(id, { name, code, description }, actorId) {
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
