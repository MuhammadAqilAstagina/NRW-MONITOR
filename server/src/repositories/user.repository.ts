import BaseRepository from "./base.repository.ts";
import prisma from "../lib/prisma.ts";
import type { User } from "@prisma/client";

class UserRepository extends BaseRepository<"user"> {
  constructor() {
    super("user");
  }

  async findByUsername(username: string): Promise<User | null> {
    return this.model.findFirst<User>({
      where: { username: String(username).toLowerCase(), deletedAt: null },
    });
  }

  async updateLastLogin(id: number | string) {
    return this.update(id, { lastLoginAt: new Date() });
  }

  async createSession(userId: number | string, refreshToken: string, expiresAt: Date | string) {
    return prisma.session.create({
      data: {
        userId: Number(userId),
        refreshToken,
        expiresAt: new Date(expiresAt),
      },
    });
  }

  async findSessionByToken(refreshToken: string) {
    return prisma.session.findFirst({
      where: { refreshToken: String(refreshToken), expiresAt: { gt: new Date() } },
      include: { user: true },
    });
  }

  async deleteSession(sessionId: string) {
    return prisma.session.deleteMany({
      where: { refreshToken: String(sessionId) },
    });
  }

  async deleteAllUserSessions(userId: number | string) {
    return prisma.session.deleteMany({
      where: { userId: Number(userId) },
    });
  }

  async deleteExpiredSessions() {
    return prisma.session.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    });
  }
}

export default new UserRepository();
