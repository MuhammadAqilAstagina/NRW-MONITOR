const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const cookieParser = require('cookie-parser');
if (process.env.NODE_ENV !== 'test') {
  require('dotenv').config();
}

const prisma = require('./lib/prisma');

const { authenticate, optionalAuth, requireRole } = require('./middleware/auth');
const { swaggerSpec, swaggerUi } = require('./config/swagger');

const authRouter = require('./routes/auth.routes');
const nodesRouter = require('./routes/nodes.routes');
const nodeTypesRouter = require('./routes/nodeTypes.routes');
const meterTypesRouter = require('./routes/meterTypes.routes');
const readingsRouter = require('./routes/readings.routes');
const edgesRouter = require('./routes/edges.routes');
const totalsRouter = require('./routes/totals.routes');
const zonesRouter = require('./routes/zones.routes');
const annotationsRouter = require('./routes/annotations.routes');
const telemetryRouter = require('./routes/telemetry.routes');
const auditRouter = require('./routes/audit.routes');
const importRouter = require('./routes/import.routes');
const nrwCalculationRouter = require('./routes/nrwCalculation.routes');
const exportRouter = require('./routes/export.routes');
const sensorDevicesRouter = require('./routes/sensorDevices.routes');
const nodesBulkRouter = require('./routes/nodesBulk.routes');
const validationRouter = require('./routes/validation.routes');

const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

const app = express();

app.use(helmet());

const telemetryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5000,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Terlalu banyak request, coba lagi nanti.' },
});

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Terlalu banyak request, coba lagi nanti.' },
});
app.use('/api', limiter);

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Terlalu banyak percobaan login, coba lagi nanti.' },
});

app.use(cors({ origin: CLIENT_URL, credentials: true }));
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

// Swagger UI
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'NRW Monitor API Docs',
}));

// Public auth routes
app.use('/api/auth/login', loginLimiter);
app.use('/api/auth', authRouter);

// Public read endpoints - optional auth for telemetry context
app.use('/api/nodes', optionalAuth, nodesRouter);
app.use('/api/node-types', optionalAuth, nodeTypesRouter);
app.use('/api/meter-types', optionalAuth, meterTypesRouter);
app.use('/api/readings', optionalAuth, readingsRouter);
app.use('/api/edges', optionalAuth, edgesRouter);
app.use('/api/totals', optionalAuth, totalsRouter);
app.use('/api/zones', optionalAuth, zonesRouter);
app.use('/api/annotations', optionalAuth, annotationsRouter);
app.use('/api/telemetry', telemetryLimiter, optionalAuth, telemetryRouter);
app.use('/api/audit', auditRouter);
app.use('/api/import', importRouter);
app.use('/api/nrw-calculations', optionalAuth, nrwCalculationRouter);
app.use('/api/export', exportRouter);
app.use('/api/sensor-devices', sensorDevicesRouter);
app.use('/api/nodes', nodesBulkRouter);
app.use('/api', validationRouter);

// Protected write endpoints will have requireRole applied in their route files

app.get('/api/health', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok', database: 'UP', timestamp: new Date().toISOString() });
  } catch {
    res.json({ status: 'ok', database: 'DOWN', timestamp: new Date().toISOString() });
  }
});

module.exports = app;
