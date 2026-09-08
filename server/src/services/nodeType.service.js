const prisma = require('../lib/prisma');
const { NotFoundError, ValidationError, ConflictError } = require('../utils/errors');

async function getNodeTypes() {
  return prisma.nodeType.findMany({ include: { _count: { select: { nodes: true } } } });
}

async function createNodeType({ code, name, color, category, description }) {
  if (!code || !name) throw new ValidationError('code & name required');

  const existing = await prisma.nodeType.findFirst({ where: { OR: [{ code }, { name }] } });
  if (existing) throw new ConflictError('Code or Name already exists');

  return prisma.nodeType.create({
    data: { code, name, color, category: category || null, description: description || null },
  });
}

async function updateNodeType(id, { code, name, color, category, description }) {
  id = Number(id);
  const existing = await prisma.nodeType.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError('NodeType', id);

  const data = {};
  if (code !== undefined) data.code = code;
  if (name !== undefined) data.name = name;
  if (color !== undefined) data.color = color;
  if (category !== undefined) data.category = category;
  if (description !== undefined) data.description = description;

  return prisma.nodeType.update({ where: { id }, data });
}

async function deleteNodeType(id) {
  id = Number(id);
  const existing = await prisma.nodeType.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError('NodeType', id);

  const nodesUsing = await prisma.node.count({ where: { typeId: id } });
  if (nodesUsing > 0) {
    throw new ConflictError('NodeType is still used by nodes');
  }

  await prisma.nodeType.delete({ where: { id } });
  return { message: 'NodeType deleted' };
}

module.exports = { getNodeTypes, createNodeType, updateNodeType, deleteNodeType };
