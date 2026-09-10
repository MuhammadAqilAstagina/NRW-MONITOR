import supertest from 'supertest';
import app from '../app.js';

export const createTestApp = () => app;

export const loginAs = async (app, username = 'admin', password = 'admin123') => {
  const res = await supertest(app)
    .post('/api/auth/login')
    .send({ username, password });

  const cookies = res.headers['set-cookie'];
  const sessionId = cookies?.[0]?.split(';')[0]?.replace('sessionId=', '');

  return { sessionId, cookies };
};

export const authRequest = (app, cookies) =>
  supertest(app).set('Cookie', cookies);

export const createTestNode = async (app, cookies, overrides = {}) => {
  const defaultNode = {
    nodeId: 'TEST-NODE-001',
    name: 'Test Node',
    typeId: 1,
    zoneId: 1,
    ...overrides
  };

  const res = await supertest(app)
    .post('/api/nodes')
    .set('Cookie', cookies)
    .send(defaultNode)
    .expect(201);

  return res.body.data;
};

export const createTestZone = async (app, cookies, overrides = {}) => {
  const defaultZone = {
    code: 'TEST-ZONE',
    name: 'Test Zone',
    description: 'Test zone for integration tests',
    ...overrides
  };

  const res = await supertest(app)
    .post('/api/zones')
    .set('Cookie', cookies)
    .send(defaultZone)
    .expect(201);

  return res.body.data;
};

export const cleanupTestData = async (prisma) => {
  await prisma.telemetryLog.deleteMany({ where: { node: { nodeId: { startsWith: 'TEST-' } } } });
  await prisma.telemetryAggregate.deleteMany({ where: { node: { nodeId: { startsWith: 'TEST-' } } } });
  await prisma.manualReading.deleteMany({ where: { node: { nodeId: { startsWith: 'TEST-' } } } });
  await prisma.reading.deleteMany({ where: { node: { nodeId: { startsWith: 'TEST-' } } } });
  await prisma.edge.deleteMany({ where: { OR: [{ fromNode: { nodeId: { startsWith: 'TEST-' } } }, { toNode: { nodeId: { startsWith: 'TEST-' } } }] } });
  await prisma.node.deleteMany({ where: { nodeId: { startsWith: 'TEST-' } } });
  await prisma.zone.deleteMany({ where: { code: { startsWith: 'TEST-' } } });
  await prisma.user.deleteMany({ where: { username: { startsWith: 'test-' } } });
  await prisma.session.deleteMany({ where: { user: { username: { startsWith: 'test-' } } } });
};

export { supertest };
