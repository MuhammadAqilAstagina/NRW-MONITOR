import BaseRepository from './base.repository.js';
import prisma from '../lib/prisma.js';

class UserRepository extends BaseRepository {
  constructor() {
    super('user');
  }

  async findByUsername(username) {
    return this.model.findFirst({
      where: { username: String(username).toLowerCase(), deletedAt: null },
    });
  }

  async updateLastLogin(id) {
    return this.update(id, { lastLoginAt: new Date() });
  }

  async createSession(userId, refreshToken, expiresAt) {
    return prisma.session.create({
      data: {
        userId: Number(userId),
        refreshToken,
        expiresAt: new Date(expiresAt),
      },
    });
  }

  async findSessionByToken(refreshToken) {
    return prisma.session.findFirst({
      where: { refreshToken: String(refreshToken), expiresAt: { gt: new Date() } },
      include: { user: true },
    });
  }

  async deleteSession(sessionId) {
    return prisma.session.deleteMany({
      where: { refreshToken: String(sessionId) },
    });
  }

  async deleteAllUserSessions(userId) {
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
