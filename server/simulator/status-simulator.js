import prisma from "../src/lib/prisma.js";
import { cacheDelPattern } from "../src/lib/redis.js";

const STATUS_OPTIONS = ["ONLINE", "ONLINE", "ONLINE", "ONLINE", "OFFLINE", "ERROR"];
const TICK_INTERVAL = 90000;

let io = null;

function setSocketIO(socketIO) {
  io = socketIO;
}

function emitStatus(nodeId, zoneId, status, isLocked, currentFlowRate, lastDataAt) {
  if (io && zoneId) {
    io.to("zone:" + zoneId).emit("status:update", {
      nodeId,
      status,
      isLocked,
      currentFlowRate,
      lastDataAt: lastDataAt?.toISOString() || null,
    });
  }
}

async function simulateStatusChange() {
  try {
    const nodes = await prisma.node.findMany({
      where: { deletedAt: null, isLocked: false },
      select: { id: true, nodeId: true, zoneId: true, status: true },
    });

    if (nodes.length === 0) return;

    const randomNode = nodes[Math.floor(Math.random() * nodes.length)];
    const newStatus = STATUS_OPTIONS[Math.floor(Math.random() * STATUS_OPTIONS.length)];

    if (newStatus === randomNode.status) return;

    const updateData = { status: newStatus, lastDataAt: new Date() };

    const updated = await prisma.node.update({
      where: { id: randomNode.id },
      data: updateData,
    });

    await cacheDelPattern("nrw:nodes:*");
    await cacheDelPattern("nrw:totals:*");

    console.log(`  [Simulator] ${randomNode.nodeId}: ${randomNode.status} → ${newStatus}`);

    emitStatus(
      updated.nodeId,
      updated.zoneId,
      updated.status,
      updated.isLocked,
      updated.currentFlowRate,
      updated.lastDataAt
    );
  } catch (err) {
    console.error("  [Simulator] Error:", err.message);
  }
}

function startSimulator(interval = TICK_INTERVAL) {
  console.log(`\n🤖 Status Simulator started (interval: ${interval / 1000}s)`);
  console.log("  Nodes with isLocked=false will be randomly toggled between ONLINE/OFFLINE/ERROR");
  console.log("  Auto-reconnect is handled by the client via WebSocket");
  console.log("  Press Ctrl+C to stop\n");
  setInterval(simulateStatusChange, interval);
}

export { startSimulator, setSocketIO };
