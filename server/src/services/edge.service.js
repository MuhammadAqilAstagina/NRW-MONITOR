const { edge: edgeRepository, audit: auditRepository } = require('../repositories');
const { NotFoundError, ValidationError, ConflictError } = require('../utils/errors');

async function getEdges(zoneId) {
  return zoneId
    ? await edgeRepository.findByZone(Number(zoneId))
    : await edgeRepository.findAllWithNodes();
}

async function createEdge({ fromNodeId, toNodeId, label, capacity, direction, diameter, material, length, roughness }, actorId) {
  if (!fromNodeId || !toNodeId) throw new ValidationError('fromNodeId & toNodeId required');

  const existing = await edgeRepository.findByNodes(fromNodeId, toNodeId);
  if (existing) throw new ConflictError('Edge already exists');

  const edge = await edgeRepository.create({
    fromNodeId: Number(fromNodeId),
    toNodeId: Number(toNodeId),
    label: label || null,
    capacity: capacity != null ? Number(capacity) : null,
    direction: direction || 'one_way',
    diameter: diameter != null ? Number(diameter) : null,
    material: material || null,
    length: length != null ? Number(length) : null,
    roughness: roughness != null ? Number(roughness) : null,
  }, { include: { fromNode: true, toNode: true } });

  await auditRepository.log({
    entityType: 'Edge',
    entityId: String(edge.id),
    action: 'CREATE',
    newData: { fromNodeId, toNodeId, label, capacity, direction },
    actorId: String(actorId),
  });

  return edge;
}

async function updateEdge(id, { label, capacity, direction, diameter, material, length, roughness }, actorId) {
  id = Number(id);
  const existing = await edgeRepository.findById(id);
  if (!existing) throw new NotFoundError('Edge', id);

  const data = {};
  if (label !== undefined) data.label = label || null;
  if (capacity !== undefined) data.capacity = capacity != null ? Number(capacity) : null;
  if (direction !== undefined) data.direction = direction;
  if (diameter !== undefined) data.diameter = diameter != null ? Number(diameter) : null;
  if (material !== undefined) data.material = material;
  if (length !== undefined) data.length = length != null ? Number(length) : null;
  if (roughness !== undefined) data.roughness = roughness != null ? Number(roughness) : null;

  const edge = await edgeRepository.update(id, data, { include: { fromNode: true, toNode: true } });

  await auditRepository.log({
    entityType: 'Edge',
    entityId: String(id),
    action: 'UPDATE',
    newData: data,
    actorId: String(actorId),
  });

  return edge;
}

async function deleteEdge(id, actorId) {
  id = Number(id);
  const existing = await edgeRepository.findById(id);
  if (!existing) throw new NotFoundError('Edge', id);

  await edgeRepository.softDelete(id);

  await auditRepository.log({
    entityType: 'Edge',
    entityId: String(id),
    action: 'SOFT_DELETE',
    oldData: { fromNodeId: existing.fromNodeId, toNodeId: existing.toNodeId },
    actorId: String(actorId),
  });

  return { message: 'Edge soft deleted' };
}

module.exports = { getEdges, createEdge, updateEdge, deleteEdge };
