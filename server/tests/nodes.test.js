const request = require('supertest');
const app = require('../src/app');

describe('API Endpoints', () => {
  describe('GET /api/health', () => {
    it('should return health status', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('status', 'ok');
    });
  });

  describe('GET /api/nodes', () => {
    it('should return all nodes', async () => {
      const res = await request(app).get('/api/nodes');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThan(0);
      expect(res.body.data[0]).toHaveProperty('name');
      expect(res.body.data[0]).toHaveProperty('type');
    });
  });

  describe('GET /api/node-types', () => {
    it('should return all node types', async () => {
      const res = await request(app).get('/api/node-types');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThan(0);
    });
  });

  describe('GET /api/edges', () => {
    it('should return all edges', async () => {
      const res = await request(app).get('/api/edges');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThan(0);
    });
  });

  describe('GET /api/totals', () => {
    it('should return totals', async () => {
      const res = await request(app).get('/api/totals');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('produksi');
      expect(res.body.data).toHaveProperty('distribusi');
      expect(res.body.data).toHaveProperty('billed');
      expect(res.body.data).toHaveProperty('breakdown');
      expect(res.body.data).toHaveProperty('nodeCount');
    });
  });

  describe('POST /api/nodes', () => {
    it('should create a new node', async () => {
      const types = await request(app).get('/api/node-types');
      const typeId = types.body.data[0].id;

      const res = await request(app)
        .post('/api/nodes')
        .send({
          nodeId: 'TEST-NODE-1',
          name: 'Test Node',
          typeId,
          posX: 100,
          posY: 200,
        });
      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('id');
      expect(res.body.data.name).toBe('Test Node');

      // Cleanup
      await request(app).delete(`/api/nodes/${res.body.data.id}`);
    });
  });

  describe('PUT /api/readings/:nodeId', () => {
    it('should upsert a reading', async () => {
      const nodes = await request(app).get('/api/nodes');
      const nodeId = nodes.body.data[0].id;

      const res = await request(app)
        .put(`/api/readings/${nodeId}`)
        .send({
          produksi: 50,
          distribusi: 40,
          billed: 30,
          pemakaian: 25,
        });
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('produksi', 50);
    });
  });
});
