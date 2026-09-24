import { nodeType as nodeTypeRepository, node as nodeRepository } from "../repositories/index.js";
import { NotFoundError, ValidationError, ConflictError } from "../utils/errors.js";

async function getNodeTypes() {
  return nodeTypeRepository.findMany({
    include: { _count: { select: { nodes: { where: { deletedAt: null } } } } },
  });
}

async function getNodeTypeById(id) {
  const nodeType = await nodeTypeRepository.findById(id, {
    include: { _count: { select: { nodes: { where: { deletedAt: null } } } } },
  });
  if (!nodeType) throw new NotFoundError("NodeType", id);
  return nodeType;
}

async function createNodeType({ code, name, color, category, description }) {
  if (!code || !name) throw new ValidationError("code & name required");
  const existing = await nodeTypeRepository.findFirst({ where: { OR: [{ code }, { name }] } });
  if (existing) throw new ConflictError("Code or Name already exists");
  return nodeTypeRepository.create({
    data: { code, name, color, category: category || null, description: description || null },
  });
}

async function updateNodeType(id, { code, name, color, category, description }) {
  id = Number(id);
  const existing = await nodeTypeRepository.findById(id);
  if (!existing) throw new NotFoundError("NodeType", id);
  const data = {};
  if (code !== undefined) data.code = code;
  if (name !== undefined) data.name = name;
  if (color !== undefined) data.color = color;
  if (category !== undefined) data.category = category;
  if (description !== undefined) data.description = description;
  return nodeTypeRepository.update(id, data);
}

async function deleteNodeType(id) {
  id = Number(id);
  const existing = await nodeTypeRepository.findById(id);
  if (!existing) throw new NotFoundError("NodeType", id);
  const nodesUsing = await nodeRepository.count({ where: { typeId: id } });
  if (nodesUsing > 0) throw new ConflictError("NodeType is still used by nodes");
  await nodeTypeRepository.softDelete(id);
  return { message: "NodeType deleted" };
}

export { getNodeTypes, getNodeTypeById, createNodeType, updateNodeType, deleteNodeType };
