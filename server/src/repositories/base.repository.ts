import prisma from "../lib/prisma.ts";
import type { PrismaClient } from "@prisma/client";

// Nama model yang dipakai repository (harus sinkron dengan schema.prisma)
export type ModelName =
  | "node"
  | "zone"
  | "edge"
  | "reading"
  | "user"
  | "nrwCalculation"
  | "nodeType"
  | "meterType";

/**
 * Delegate model Prisma versi longgar (loose).
 * SATU-SATUNYA titik lepas-nya tipe Prisma di base repository — argumen query
 * di-pass-through tanpa validasi field, hasil di-cast ke generic `T`
 * (default unknown) agar subclass/service dapat annotate return type sendiri.
 * Alasan: union delegate Prisma tidak callable oleh TypeScript.
 */
interface LooseModel {
  findMany<T = unknown>(args?: Record<string, unknown>): Promise<T[]>;
  findFirst<T = unknown>(args?: Record<string, unknown>): Promise<T | null>;
  create<T = unknown>(args: Record<string, unknown>): Promise<T>;
  update<T = unknown>(args: Record<string, unknown>): Promise<T>;
  upsert<T = unknown>(args: Record<string, unknown>): Promise<T>;
  delete<T = unknown>(args: Record<string, unknown>): Promise<T>;
  deleteMany<T = number>(args?: Record<string, unknown>): Promise<T>;
  count(args?: Record<string, unknown>): Promise<number>;
}

interface FindManyOptions {
  where?: Record<string, unknown>;
  include?: Record<string, unknown>;
  select?: Record<string, unknown>;
  orderBy?: Record<string, unknown> | Record<string, unknown>[];
  take?: number;
  skip?: number;
  cursor?: Record<string, unknown>;
}

interface FindFirstOptions {
  where?: Record<string, unknown>;
  include?: Record<string, unknown>;
  select?: Record<string, unknown>;
  orderBy?: Record<string, unknown> | Record<string, unknown>[];
}

interface WriteOptions {
  include?: Record<string, unknown>;
  select?: Record<string, unknown>;
}

class BaseRepository<K extends ModelName> {
  protected model: LooseModel;

  constructor(modelName: K) {
    const model = prisma[modelName] as unknown as LooseModel | undefined;
    if (!model) {
      throw new Error(`Model "${modelName}" not found in Prisma client`);
    }
    this.model = model;
  }

  async findMany<T = unknown>(options: FindManyOptions = {}): Promise<T[]> {
    const { where = {}, include, select, orderBy, take, skip, cursor } = options;
    const defaultWhere = { deletedAt: null };
    return this.model.findMany<T>({
      where: { ...defaultWhere, ...where },
      include,
      select,
      orderBy,
      take,
      skip,
      cursor,
    });
  }

  async findById<T = unknown>(id: number | string, options: WriteOptions = {}): Promise<T | null> {
    const { include } = options;
    return this.model.findFirst<T>({
      where: { id: Number(id), deletedAt: null },
      include,
    });
  }

  async findFirst<T = unknown>(options: FindFirstOptions = {}): Promise<T | null> {
    const { where = {}, include, orderBy } = options;
    const defaultWhere = { deletedAt: null };
    return this.model.findFirst<T>({
      where: { ...defaultWhere, ...where },
      include,
      orderBy,
    });
  }

  async create<T = unknown>(data: Record<string, unknown>, options: WriteOptions = {}): Promise<T> {
    const { include } = options;
    return this.model.create<T>({
      data,
      include,
    });
  }

  async update<T = unknown>(
    id: number | string,
    data: Record<string, unknown>,
    options: WriteOptions = {}
  ): Promise<T> {
    const { include } = options;
    return this.model.update<T>({
      where: { id: Number(id) },
      data,
      include,
    });
  }

  async softDelete(id: number | string) {
    return this.model.update({
      where: { id: Number(id) },
      data: { deletedAt: new Date() },
    });
  }

  /**
   * findMany tanpa auto-filter `deletedAt: null` (setara akses `this.model`
   * langsung dari luar). Dipakai service yang sebelumnya memanggil
   * `repo.model.findMany(...)` agar perilaku identik.
   */
  async findManyRaw<T = unknown>(args: Record<string, unknown>): Promise<T[]> {
    return this.model.findMany<T>(args);
  }

  async count(options: { where?: Record<string, unknown> } = {}): Promise<number> {
    const { where = {} } = options;
    const defaultWhere = { deletedAt: null };
    return this.model.count({
      where: { ...defaultWhere, ...where },
    });
  }

  async transaction<T>(
    callback: (
      tx: Omit<
        PrismaClient,
        "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends"
      >
    ) => Promise<T>
  ): Promise<T> {
    return prisma.$transaction(callback);
  }
}

export default BaseRepository;
export {
  type LooseModel,
  type FindManyOptions,
  type FindFirstOptions,
  type WriteOptions,
};
