import { nodeType as nodeTypeRepository, node as nodeRepository } from "../repositories/index.ts";
import { NotFoundError, ValidationError, ConflictError } from "../utils/errors.ts";

interface NodeTypePayload {
  code?: string;
  name?: string;
  color?: string;
  category?: string | null;
  description?: string | null;
}

async function getNodeTypes() {
  return nodeTypeRepository.findMany({
    include: { _count: { select: { nodes: { where: { deletedAt: null } } } } },
  });
}

async function getNodeTypeById(id: number | string) {
  const nodeType = await nodeTypeRepository.findById(id, {
    include: { _count: { select: { nodes: { where: { deletedAt: null } } } } },
  });
  if (!nodeType) throw new NotFoundError("NodeType", id);
  return nodeType;
}

async function createNodeType({ code, name, color, category, description }: NodeTypePayload) {
  if (!code || !name) throw new ValidationError("code & name required");
  const existing = await nodeTypeRepository.findFirst({ where: { OR: [{ code }, { name }] } });
  if (existing) throw new ConflictError("Code or Name already exists");
  return nodeTypeRepository.create(
    { code, name, color, category: category || null, description: description || null },
    { include: { _count: { select: { nodes: { where: { deletedAt: null } } } } } }
  );
}

async function updateNodeType(id: number | string, fields: NodeTypePayload) {
  id = Number(id);
  const existing = await nodeTypeRepository.findById(id);
  if (!existing) throw new NotFoundError("NodeType", id);
  const { code, name, color, category, description } = fields;
  const data: Record<string, unknown> = {};
  if (code !== undefined) data.code = code;
  if (name !== undefined) data.name = name;
  if (color !== undefined) data.color = color;
  if (category !== undefined) data.category = category;
  if (description !== undefined) data.description = description;
  return nodeTypeRepository.update(id, data);
}

async function deleteNodeType(id: number | string) {
  id = Number(id);
  const existing = await nodeTypeRepository.findById(id);
  if (!existing) throw new NotFoundError("NodeType", id);
  const nodesUsing = await nodeRepository.count({ where: { typeId: id } });
  if (nodesUsing > 0) throw new ConflictError("NodeType is still used by nodes");
  await nodeTypeRepository.softDelete(id);
  return { message: "NodeType deleted" };
}

export { getNodeTypes, getNodeTypeById, createNodeType, updateNodeType, deleteNodeType };
