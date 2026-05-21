import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import { healthRouter } from '../src/routes/health.js';

function createHealthTestApp() {
  const app = express();
  app.use('/api/health', healthRouter);
  return app;
}

test('GET /api/health returns service status', async () => {
  const app = createHealthTestApp();
  const res = await request(app).get('/api/health');

  assert.equal(res.status, 200);
  assert.equal(res.body.ok, true);
  assert.equal(res.body.service, 'voyage-backend');
  assert.ok(res.body.time);
  assert.ok(res.body.mongo);
});
