import http from 'node:http';
import { Server } from 'socket.io';
import app from './app.js';
import { setupSocket } from './sockets/socketHandler.js';
import { user as userRepository } from './repositories/index.js';
import { getRedisClient, disconnectRedis } from './lib/redis.js';
import { startSimulator, setSocketIO } from '../simulator/status-simulator.js';
import dotenv from 'dotenv';

dotenv.config();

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



server.listen(PORT, HOST, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  userRepository.deleteExpiredSessions().catch(() => {});
  setInterval(() => userRepository.deleteExpiredSessions().catch(() => {}), 24 * 60 * 60 * 1000);

  if (process.env.SIMULATOR_ENABLED === 'true') {
    setSocketIO(io);
    startSimulator(15000);
  }
});

process.on('SIGINT', async () => {
  console.log('Shutting down...');
  await disconnectRedis();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('Shutting down...');
  await disconnectRedis();
  process.exit(0);
});

export { server, io };
