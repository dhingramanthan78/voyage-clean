import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import { uploadVisaDocuments } from '../src/middleware/upload.js';
import { errorHandler } from '../src/middleware/errorHandler.js';

function createUploadTestApp() {
  const app = express();
  app.post('/upload-test', uploadVisaDocuments, (req, res) => {
    res.json({
      ok: true,
      fields: Object.keys(req.body || {}),
      files: Object.keys(req.files || {})
    });
  });
  app.use(errorHandler);
  return app;
}

test('uploadVisaDocuments accepts valid multipart fields', async (t) => {
  const app = createUploadTestApp();
  const res = await request(app)
    .post('/upload-test')
    .field('applicantName', 'Test User')
    .attach('passport', Buffer.from('%PDF-1.4'), {
      filename: 'passport.pdf',
      contentType: 'application/pdf'
    });

  assert.equal(res.status, 200);
  assert.equal(res.body.ok, true);
  assert.ok(res.body.fields.includes('applicantName'));
  assert.ok(res.body.files.includes('passport'));
});

test('uploadVisaDocuments rejects unsupported mime type', async () => {
  const app = createUploadTestApp();
  const res = await request(app)
    .post('/upload-test')
    .attach('passport', Buffer.from('plain-text'), {
      filename: 'notes.txt',
      contentType: 'text/plain'
    });

  assert.equal(res.status, 400);
  assert.match(res.body.error, /Only JPEG, PNG, and PDF/);
});
