const prisma = require('../lib/prisma');

class BaseRepository {
  constructor(modelName) {
    this.model = prisma[modelName];
    if (!this.model) {
      throw new Error(`Model "${modelName}" not found in Prisma client`);
    }
  }

  async findMany(options = {}) {
    const { where = {}, include, orderBy, take, skip, cursor } = options;
    const defaultWhere = { deletedAt: null };
    return this.model.findMany({
      where: { ...defaultWhere, ...where },
      include,
      orderBy,
      take,
      skip,
      cursor,
    });
  }

  async findById(id, options = {}) {
    const { include } = options;
    return this.model.findFirst({
      where: { id: Number(id), deletedAt: null },
      include,
    });
  }

  async findFirst(options = {}) {
    const { where = {}, include, orderBy } = options;
    const defaultWhere = { deletedAt: null };
    return this.model.findFirst({
      where: { ...defaultWhere, ...where },
      include,
      orderBy,
    });
  }

  async create(data, options = {}) {
    const { include } = options;
    return this.model.create({
      data,
      include,
    });
  }

  async update(id, data, options = {}) {
    const { include } = options;
    return this.model.update({
      where: { id: Number(id) },
      data,
      include,
    });
  }

  async upsert(where, create, update, options = {}) {
    const { include } = options;
    return this.model.upsert({
      where,
      create,
      update,
      include,
    });
  }

  async softDelete(id) {
    return this.model.update({
      where: { id: Number(id) },
      data: { deletedAt: new Date() },
    });
  }

  async hardDelete(id) {
    return this.model.delete({
      where: { id: Number(id) },
    });
  }

  async count(options = {}) {
    const { where = {} } = options;
    const defaultWhere = { deletedAt: null };
    return this.model.count({
      where: { ...defaultWhere, ...where },
    });
  }

  async exists(id) {
    const record = await this.model.findFirst({
      where: { id: Number(id), deletedAt: null },
      select: { id: true },
    });
    return !!record;
  }

  async transaction(callback) {
    return prisma.$transaction(callback);
  }
}

module.exports = BaseRepository;