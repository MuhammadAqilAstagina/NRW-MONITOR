const http = require('node:http');
const { Server } = require('socket.io');
const app = require('./app');
const { setupSocket } = require('./sockets/socketHandler');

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

if (process.env.WORKER_ENABLED === 'true') {
  const { runWorker } = require('./workers/timeseries.worker');
  runWorker();
}

server.listen(PORT, HOST, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

module.exports = { server, io };
