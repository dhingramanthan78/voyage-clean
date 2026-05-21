import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import { submissionsCrudRouter } from '../src/routes/submissions-crud.js';
import { errorHandler } from '../src/middleware/errorHandler.js';

function createSubmissionsTestApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/submissions-crud', submissionsCrudRouter);
  app.use(errorHandler);
  return app;
}

test('POST /api/submissions-crud rejects invalid body', async () => {
  const app = createSubmissionsTestApp();
  const res = await request(app)
    .post('/api/submissions-crud')
    .send({ type: 'demo' });

  assert.equal(res.status, 400);
  assert.match(res.body.error, /type, formName and payload/);
});
