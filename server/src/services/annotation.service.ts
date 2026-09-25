import prisma from "../lib/prisma.ts";
import { safeFloat } from "../utils/formatters.ts";
import { NotFoundError } from "../utils/errors.ts";

interface AnnotationPayload {
  zoneId?: string | number | null;
  posX?: unknown;
  posY?: unknown;
  width?: unknown;
  height?: unknown;
  color?: string;
}

type AnnotationUpdatePayload = Omit<AnnotationPayload, "zoneId">;

async function getAnnotations(zoneId?: unknown) {
  const where = zoneId ? { zoneId: Number(zoneId) } : {};
  return prisma.annotation.findMany({ where });
}

async function createAnnotation({
  zoneId,
  posX,
  posY,
  width,
  height,
  color,
}: AnnotationPayload) {
  return prisma.annotation.create({
    data: {
      zoneId: zoneId ? Number(zoneId) : null,
      posX: safeFloat(posX) || 0,
      posY: safeFloat(posY) || 0,
      width: safeFloat(width) || 200,
      height: safeFloat(height) || 100,
      color: color || "#FFE082",
    },
  });
}

async function updateAnnotation(id: number | string, fields: AnnotationUpdatePayload) {
  id = Number(id);
  const existing = await prisma.annotation.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError("Annotation", id);

  const { posX, posY, width, height, color } = fields;
  const data: Record<string, unknown> = {};
  if (posX !== undefined) data.posX = safeFloat(posX);
  if (posY !== undefined) data.posY = safeFloat(posY);
  if (width !== undefined) data.width = safeFloat(width);
  if (height !== undefined) data.height = safeFloat(height);
  if (color !== undefined) data.color = color;

  return prisma.annotation.update({ where: { id }, data });
}

async function deleteAnnotation(id: number | string) {
  id = Number(id);
  const existing = await prisma.annotation.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError("Annotation", id);

  await prisma.annotation.delete({ where: { id } });
  return { message: "Annotation deleted" };
}

export { getAnnotations, createAnnotation, updateAnnotation, deleteAnnotation };
