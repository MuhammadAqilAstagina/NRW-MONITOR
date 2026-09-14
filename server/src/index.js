const http = require('node:http');
const { Server } = require('socket.io');
const app = require('./app');
const { setupSocket } = require('./sockets/socketHandler');
const { user: userRepository } = require('./repositories');
const { getRedisClient, disconnectRedis } = require('./lib/redis');

require('dotenv').config();

const PORT = process.env.PORT || 3001;
const HOST = 'localhost';
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: CLIENT_URL,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  },
});

setupSocket(io);
app.set('io', io);

(async () => {
  try {
    await getRedisClient();
    console.log('✅ Redis initialized');
  } catch (err) {
    console.error('⚠️ Redis initialization failed:', err.message);
  }
})();

if (process.env.WORKER_ENABLED === 'true') {
  const { runWorker } = require('./workers/timeseries.worker');
  runWorker();
}

if (process.env.MQTT_ENABLED === 'true') {
  const { connectMqtt } = require('./lib/mqttClient');
  connectMqtt(io);
}

server.listen(PORT, HOST, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  userRepository.deleteExpiredSessions().catch(() => {});
  setInterval(() => userRepository.deleteExpiredSessions().catch(() => {}), 24 * 60 * 60 * 1000);
});

process.on('SIGINT', async () => {
  console.log('Shutting down...');
  const { disconnectMqtt } = require('./lib/mqttClient');
  disconnectMqtt();
  await disconnectRedis();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('Shutting down...');
  const { disconnectMqtt } = require('./lib/mqttClient');
  disconnectMqtt();
  await disconnectRedis();
  process.exit(0);
});

module.exports = { server, io };
