import { parseCookie } from "cookie";
import type { Server, Socket } from "socket.io";
import { user as userRepository } from "../repositories/index.ts";
import prisma from "../lib/prisma.ts";
import { cacheDelPattern } from "../lib/redis.ts";
import type { SessionUser } from "../types/index.ts";

declare module "socket.io" {
  interface Socket {
    user?: SessionUser | null;
    isAnonymous?: boolean;
  }
}

function errMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

function setupSocket(io: Server) {
  io.use((socket: Socket, next) => {
    try {
      const rawCookie = socket.handshake.headers.cookie;
      if (!rawCookie) {
        socket.user = null;
        socket.isAnonymous = true;
        return next();
      }

      // PERBAIKAN: Langsung panggil fungsi parseCookie yang di-import
      const parsed = parseCookie(rawCookie);
      const sessionId = parsed.sessionId;

      if (!sessionId) {
        socket.user = null;
        socket.isAnonymous = true;
        return next();
      }

      userRepository
        .findSessionByToken(sessionId)
        .then((session) => {
          if (!session || !session.user) {
            socket.user = null;
            socket.isAnonymous = true;
            return next();
          }

          if (!session.user.isActive) {
            return next(new Error("Account is deactivated"));
          }

          socket.user = {
            id: session.user.id,
            username: session.user.username,
            role: session.user.role,
            name: session.user.name,
          };
          socket.isAnonymous = false;
          next();
        })
        .catch(() => {
          socket.user = null;
          socket.isAnonymous = true;
          next();
        });
    } catch {
      socket.user = null;
      socket.isAnonymous = true;
      next();
    }
  });

  io.on("connection", (socket) => {
    console.log(
      "Client connected:",
      socket.id,
      "(user:",
      socket.user?.username || "anonymous",
      ")"
    );

    socket.on("join:zone", (zoneId: string | number) => {
      if (zoneId) socket.join("zone:" + zoneId);
    });

    socket.on("leave:zone", (zoneId: string | number) => {
      if (zoneId) socket.leave("zone:" + zoneId);
    });

    socket.on("node:reconnect", async (nodeId: string) => {
      try {
        if (socket.isAnonymous) return;
        const node = await prisma.node.findFirst({ where: { nodeId: nodeId } });
        if (!node || node.isLocked || !["OFFLINE", "ERROR"].includes(node.status)) return;
        const updated = await prisma.node.update({
          where: { id: node.id },
          data: { status: "ONLINE", lastDataAt: new Date() },
        });
        await cacheDelPattern("nrw:nodes:*");
        await cacheDelPattern("nrw:totals:*");
        if (updated.zoneId) {
          io.to("zone:" + updated.zoneId).emit("status:update", {
            nodeId: updated.nodeId,
            status: updated.status,
            isLocked: updated.isLocked,
            currentFlowRate: updated.currentFlowRate,
            lastDataAt: updated.lastDataAt?.toISOString() || null,
          });
        }
      } catch (err) {
        console.error("[Socket] node:reconnect error:", errMessage(err));
      }
    });

    socket.on("nodes:reconnect", async (nodeIds: unknown) => {
      try {
        if (socket.isAnonymous || !Array.isArray(nodeIds) || nodeIds.length === 0) return;
        const nodes = await prisma.node.findMany({
          where: {
            nodeId: { in: nodeIds },
            isLocked: false,
            status: { in: ["OFFLINE", "ERROR"] },
            deletedAt: null,
          },
        });
        if (nodes.length === 0) return;
        const now = new Date();
        await prisma.node.updateMany({
          where: { id: { in: nodes.map((n) => n.id) } },
          data: { status: "ONLINE", lastDataAt: now },
        });
        await cacheDelPattern("nrw:nodes:*");
        await cacheDelPattern("nrw:totals:*");
        for (const node of nodes) {
          if (node.zoneId) {
            io.to("zone:" + node.zoneId).emit("status:update", {
              nodeId: node.nodeId,
              status: "ONLINE",
              isLocked: node.isLocked,
              currentFlowRate: node.currentFlowRate,
              lastDataAt: now.toISOString(),
            });
          }
        }
      } catch (err) {
        console.error("[Socket] nodes:reconnect error:", errMessage(err));
      }
    });

    socket.on("disconnect", () => {
      console.log("Client disconnected:", socket.id);
    });
  });
}

export { setupSocket };
