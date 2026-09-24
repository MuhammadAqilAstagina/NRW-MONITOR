import { createClient } from "redis";

let redisClient = null;
let isConnected = false;

async function getRedisClient() {
  if (redisClient && isConnected) return redisClient;

  try {
    redisClient = createClient({
      url: process.env.REDIS_URL || "redis://localhost:6379",
      socket: {
        reconnectStrategy: (retries) => {
          if (retries > 10) {
            console.error("❌ Redis: Max reconnection attempts reached");
            return new Error("Max reconnection attempts");
          }
          return Math.min(retries * 100, 3000);
        },
      },
    });

    redisClient.on("error", (err) => {
      console.error("❌ Redis error:", err.message);
      isConnected = false;
    });

    redisClient.on("connect", () => {
      console.log("✅ Redis connected");
      isConnected = true;
    });

    redisClient.on("disconnect", () => {
      console.log("⚠️ Redis disconnected");
      isConnected = false;
    });

    await redisClient.connect();
    return redisClient;
  } catch (err) {
    console.error("❌ Redis connection failed:", err.message);
    isConnected = false;
    return null;
  }
}

// Cache helper with TTL
async function cacheGet(key) {
  try {
    const client = await getRedisClient();
    if (!client) return null;
    const data = await client.get(key);
    return data ? JSON.parse(data) : null;
  } catch (err) {
    console.error("Cache get error:", err.message);
    return null;
  }
}

async function cacheSet(key, value, ttlSeconds = 60) {
  try {
    const client = await getRedisClient();
    if (!client) return false;
    await client.setEx(key, ttlSeconds, JSON.stringify(value));
    return true;
  } catch (err) {
    console.error("Cache set error:", err.message);
    return false;
  }
}

async function cacheDel(key) {
  try {
    const client = await getRedisClient();
    if (!client) return false;
    await client.del(key);
    return true;
  } catch (err) {
    console.error("Cache delete error:", err.message);
    return false;
  }
}

async function cacheDelPattern(pattern) {
  try {
    const client = await getRedisClient();
    if (!client) return false;

    if (!pattern.startsWith("nrw:")) {
      console.warn(`Cache: pattern "${pattern}" tidak diawali nrw: — dibuang`);
      return false;
    }

    let cursor = 0;
    const SCAN_COUNT = 100;
    let deleted = 0;

    do {
      const result = await client.scan(cursor, {
        MATCH: pattern,
        COUNT: SCAN_COUNT,
      });

      const keys = Array.isArray(result.keys) ? result.keys : [];

      if (keys.length > 0) {
        const res = await client.unlink(keys);
        deleted += Number(res) || 0;
      }

      cursor = Number(result.cursor);
    } while (cursor !== 0);

    if (deleted > 0) {
      console.log(`Cache: invalidated ${deleted} keys for pattern ${pattern}`);
    }
    return true;
  } catch (err) {
    console.error("Cache delete pattern error:", err.message);
    return false;
  }
}

// Cache TTL constants (in seconds)
const CACHE_TTL = {
  TOTALS: 3600,
  NRW_HISTORY: 3600,
  NODES: 3600,
  EDGES: 3600,
  ZONES: 86400,
};

const CACHE_KEYS = {
  TOTALS: (zoneId) => `nrw:totals:${zoneId || "all"}`,
  NRW_HISTORY: (zoneId, period) => `nrw:history:${zoneId || "all"}:${period || "all"}`,
  NODES: (zoneId) => `nrw:nodes:${zoneId || "all"}`,
  EDGES: (zoneId) => `nrw:edges:${zoneId || "all"}`,
  ZONES: () => "nrw:zones:all",
};

async function disconnectRedis() {
  try {
    if (redisClient && isConnected) {
      await redisClient.quit();
      isConnected = false;
      redisClient = null;
    }
  } catch (err) {
    console.error("Redis disconnect error:", err.message);
  }
}

export {
  getRedisClient,
  cacheGet,
  cacheSet,
  cacheDel,
  cacheDelPattern,
  CACHE_TTL,
  CACHE_KEYS,
  disconnectRedis,
};
