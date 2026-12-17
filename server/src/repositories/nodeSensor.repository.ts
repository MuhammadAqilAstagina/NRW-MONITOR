import prisma from "../lib/prisma.ts";

export type NodeSensorInput = {
  nodeId: number;
  niId: number;
  instrument: string;
  value: number;
  unit: string | null;
};

export async function upsertMany(sensors: NodeSensorInput[]): Promise<void> {
  if (sensors.length === 0) return;
  await prisma.$transaction(sensors.map((sensor) => prisma.nodeSensor.upsert({
    where: { nodeId_niId: { nodeId: sensor.nodeId, niId: sensor.niId } },
    update: { instrument: sensor.instrument, value: sensor.value, unit: sensor.unit },
    create: sensor,
  })));
}
