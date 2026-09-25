import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const { scanMock, unlinkMock, getMock, setExMock, delMock, connectMock, quitMock } = vi.hoisted(
  () => ({
    scanMock: vi.fn(),
    unlinkMock: vi.fn(),
    getMock: vi.fn(),
    setExMock: vi.fn(),
    delMock: vi.fn(),
    connectMock: vi.fn(),
    quitMock: vi.fn(),
  })
);

vi.mock("redis", () => ({
  createClient: vi.fn(() => ({
    on: vi.fn(),
    connect: connectMock,
    quit: quitMock,
    get: getMock,
    setEx: setExMock,
    del: delMock,
    scan: scanMock,
    unlink: unlinkMock,
  })),
}));

const { cacheGet, cacheSet, cacheDel, cacheDelPattern, CACHE_TTL, CACHE_KEYS, disconnectRedis } =
  await import("../../lib/redis.ts");

describe("redis cache helpers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(async () => {
    await disconnectRedis();
  });

  describe("CACHE_KEYS namespace", () => {
    it("menggunakan prefix nrw: untuk semua key", () => {
      expect(CACHE_KEYS.NODES()).toBe("nrw:nodes:all");
      expect(CACHE_KEYS.NODES(5)).toBe("nrw:nodes:5");
      expect(CACHE_KEYS.EDGES()).toBe("nrw:edges:all");
      expect(CACHE_KEYS.TOTALS()).toBe("nrw:totals:all");
      expect(CACHE_KEYS.TOTALS("A")).toBe("nrw:totals:A");
      expect(CACHE_KEYS.ZONES()).toBe("nrw:zones:all");
      expect(CACHE_KEYS.NRW_HISTORY("A", "7d")).toBe("nrw:history:A:7d");
    });
  });

  describe("CACHE_TTL guardrail", () => {
    it("data telemetri/totalan menggunakan 3600 detik", () => {
      expect(CACHE_TTL.NODES).toBe(3600);
      expect(CACHE_TTL.EDGES).toBe(3600);
      expect(CACHE_TTL.TOTALS).toBe(3600);
      expect(CACHE_TTL.NRW_HISTORY).toBe(3600);
    });

    it("data master menggunakan 86400 detik", () => {
      expect(CACHE_TTL.ZONES).toBe(86400);
    });
  });

  describe("cacheSet", () => {
    it("selalu menyertakan TTL (EX)", async () => {
      setExMock.mockResolvedValue("OK");
      const result = await cacheSet("nrw:nodes:all", { ok: true }, CACHE_TTL.NODES);
      expect(result).toBe(true);
      expect(setExMock).toHaveBeenCalledWith("nrw:nodes:all", 3600, JSON.stringify({ ok: true }));
    });
  });

  describe("cacheGet", () => {
    it("mengembalikan data JSON", async () => {
      getMock.mockResolvedValue(JSON.stringify({ value: 1 }));
      const data = await cacheGet("nrw:nodes:all");
      expect(data).toEqual({ value: 1 });
    });

    it("mengembalikan null jika key tidak ada", async () => {
      getMock.mockResolvedValue(null);
      const data = await cacheGet("nrw:nodes:missing");
      expect(data).toBeNull();
    });
  });

  describe("cacheDel", () => {
    it("menghapus key tunggal", async () => {
      delMock.mockResolvedValue(1);
      const result = await cacheDel("nrw:nodes:1");
      expect(result).toBe(true);
      expect(delMock).toHaveBeenCalledWith("nrw:nodes:1");
    });
  });

  describe("cacheDelPattern", () => {
    it("menolak pattern yang tidak diawali nrw:", async () => {
      const result = await cacheDelPattern("nodes:*");
      expect(result).toBe(false);
      expect(scanMock).not.toHaveBeenCalled();
      expect(unlinkMock).not.toHaveBeenCalled();
    });

    it("menggunakan SCAN (bukan KEYS) untuk pattern nrw:", async () => {
      scanMock.mockResolvedValueOnce({ cursor: 0, keys: ["nrw:nodes:1", "nrw:nodes:2"] });
      unlinkMock.mockResolvedValue(2);

      const result = await cacheDelPattern("nrw:nodes:*");

      expect(result).toBe(true);
      expect(scanMock).toHaveBeenCalledTimes(1);
      expect(scanMock).toHaveBeenCalledWith(0, { MATCH: "nrw:nodes:*", COUNT: 100 });
      expect(unlinkMock).toHaveBeenCalledWith(["nrw:nodes:1", "nrw:nodes:2"]);
      expect(scanMock).not.toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ KEYS: true })
      );
    });

    it("menangani multi-batch SCAN dengan cursor", async () => {
      scanMock
        .mockResolvedValueOnce({ cursor: "25", keys: ["nrw:nodes:1"] })
        .mockResolvedValueOnce({ cursor: "50", keys: ["nrw:nodes:2"] })
        .mockResolvedValueOnce({ cursor: 0, keys: ["nrw:nodes:3"] });
      unlinkMock.mockResolvedValue(1);

      const result = await cacheDelPattern("nrw:nodes:*");

      expect(result).toBe(true);
      expect(scanMock).toHaveBeenCalledTimes(3);
      expect(unlinkMock).toHaveBeenCalledTimes(3);
      expect(unlinkMock).toHaveBeenNthCalledWith(1, ["nrw:nodes:1"]);
      expect(unlinkMock).toHaveBeenNthCalledWith(3, ["nrw:nodes:3"]);
    });

    it("tidak memanggil unlink jika tidak ada key", async () => {
      scanMock.mockResolvedValueOnce({ cursor: 0, keys: [] });

      const result = await cacheDelPattern("nrw:nodes:*");

      expect(result).toBe(true);
      expect(unlinkMock).not.toHaveBeenCalled();
    });

    it("mengembalikan false jika Redis error", async () => {
      scanMock.mockRejectedValueOnce(new Error("connection refused"));

      const result = await cacheDelPattern("nrw:nodes:*");

      expect(result).toBe(false);
    });

    it("tidak pernah memanggil client.keys", async () => {
      const { getRedisClient } = await import("../../lib/redis.ts");
      const client = await getRedisClient();
      expect(client?.keys).toBeUndefined();

      scanMock.mockResolvedValueOnce({ cursor: 0, keys: [] });
      await cacheDelPattern("nrw:nodes:*");
      expect(client?.keys).toBeUndefined();
    });
  });
});
