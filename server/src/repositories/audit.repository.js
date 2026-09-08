const prisma = require('../lib/prisma');

class AuditRepository {
  async log(data) {
    const { entityType, entityId, action, oldData, newData, changedFields, actorId, actorType, ipAddress, userAgent, correlationId } = data;
    
    return prisma.auditLog.create({
      data: {
        entityType: String(entityType),
        entityId: String(entityId),
        action: String(action),
        oldData: oldData || null,
        newData: newData || null,
        changedFields: changedFields ? JSON.stringify(changedFields) : '[]',
        actorId: String(actorId),
        actorType: actorType || 'USER',
        ipAddress: ipAddress || null,
        userAgent: userAgent || null,
        correlationId: correlationId || null,
        createdAt: new Date(),
      },
    });
  }

  async findByEntity(entityType, entityId, options = {}) {
    const { limit = 50, startDate, endDate } = options;
    const where = { entityType: String(entityType), entityId: String(entityId) };
    
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    return prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: Math.min(limit, 200),
    });
  }

  async findByActor(actorId, options = {}) {
    const { limit = 50, startDate, endDate } = options;
    const where = { actorId: String(actorId) };
    
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    return prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: Math.min(limit, 200),
    });
  }

  async findRecent(options = {}) {
    const { limit = 100, startDate, endDate, entityType, action } = options;
    const where = {};
    
    if (entityType) where.entityType = String(entityType);
    if (action) where.action = String(action);
    
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    return prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: Math.min(limit, 500),
    });
  }
}

module.exports = new AuditRepository();