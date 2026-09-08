const BaseRepository = require('./base.repository');
const prisma = require('../lib/prisma');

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

  async createSession(userId, refreshToken, expiresAt, userAgent, ipAddress) {
    return prisma.session.create({
      data: {
        userId: Number(userId),
        refreshToken,
        expiresAt: new Date(expiresAt),
        userAgent: userAgent || null,
        ipAddress: ipAddress || null,
      },
    });
  }

  async findSessionByToken(refreshToken) {
    return prisma.session.findFirst({
      where: { refreshToken: String(refreshToken), revokedAt: null, expiresAt: { gt: new Date() } },
      include: { user: true },
    });
  }

  async revokeSession(refreshToken) {
    return prisma.session.updateMany({
      where: { refreshToken: String(refreshToken) },
      data: { revokedAt: new Date() },
    });
  }

  async revokeAllUserSessions(userId) {
    return prisma.session.updateMany({
      where: { userId: Number(userId), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async deleteExpiredSessions() {
    return prisma.session.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    });
  }
}

module.exports = new UserRepository();
