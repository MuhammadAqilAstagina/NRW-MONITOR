const { createClient } = require('redis');

let redisClient = null;
let isConnected = false;

async function getRedisClient() {
  if (redisClient && isConnected) return redisClient;

  try {
    redisClient = createClient({
      url: process.env.REDIS_URL || 'redis://localhost:6379',
      socket: {
        reconnectStrategy: (retries) => {
          if (retries > 10) {
            console.error('❌ Redis: Max reconnection attempts reached');
            return new Error('Max reconnection attempts');
          }
          return Math.min(retries * 100, 3000);
        },
      },
    });

    redisClient.on('error', (err) => {
      console.error('❌ Redis error:', err.message);
      isConnected = false;
    });

    redisClient.on('connect', () => {
      console.log('✅ Redis connected');
      isConnected = true;
    });

    redisClient.on('disconnect', () => {
      console.log('⚠️ Redis disconnected');
      isConnected = false;
    });

    await redisClient.connect();
    return redisClient;
  } catch (err) {
    console.error('❌ Redis connection failed:', err.message);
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
    console.error('Cache get error:', err.message);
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
    console.error('Cache set error:', err.message);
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
    console.error('Cache delete error:', err.message);
    return false;
  }
}

async function cacheDelPattern(pattern) {
  try {
    const client = await getRedisClient();
    if (!client) return false;
    const keys = await client.keys(pattern);
    if (keys.length > 0) {
      await client.del(keys);
    }
    return true;
  } catch (err) {
    console.error('Cache delete pattern error:', err.message);
    return false;
  }
}

// Cache TTL constants (in seconds)
const CACHE_TTL = {
  TOTALS: 30,           // Zone totals - 30 seconds
  TELEMETRY_LATEST: 10,  // Latest telemetry - 10 seconds
  NRW_HISTORY: 300,      // NRW history - 5 minutes
  NODES: 60,             // Node list - 1 minute
  EDGES: 60,             // Edge list - 1 minute
  ZONES: 120,            // Zone list - 2 minutes
  SESSION: 3600,         // Session - 1 hour
};

// Cache key generators
const CACHE_KEYS = {
  TOTALS: (zoneId) => `totals:${zoneId || 'all'}`,
  TELEMETRY_LATEST: (nodeId) => `telemetry:latest:${nodeId}`,
  NRW_HISTORY: (zoneId, period) => `nrw:history:${zoneId || 'all'}:${period || 'all'}`,
  NODES: (zoneId) => `nodes:${zoneId || 'all'}`,
  EDGES: (zoneId) => `edges:${zoneId || 'all'}`,
  ZONES: () => 'zones:all',
};

async function disconnectRedis() {
  try {
    if (redisClient && isConnected) {
      await redisClient.quit();
      isConnected = false;
      redisClient = null;
    }
  } catch (err) {
    console.error('Redis disconnect error:', err.message);
  }
}

module.exports = {
  getRedisClient,
  cacheGet,
  cacheSet,
  cacheDel,
  cacheDelPattern,
  CACHE_TTL,
  CACHE_KEYS,
  disconnectRedis,
};
