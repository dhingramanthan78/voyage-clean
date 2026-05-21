import test from 'node:test';
import assert from 'node:assert/strict';
import { createSubmission } from '../src/controllers/submissionController.js';
import { HttpError } from '../src/lib/httpError.js';

function createMockRes() {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    }
  };
  return res;
}

test('createSubmission returns 400 when payload is invalid', async () => {
  const req = { body: { type: 'demo' } };
  const res = createMockRes();
  let passedError = null;

  await createSubmission(req, res, (err) => {
    passedError = err;
  });

  assert.ok(passedError instanceof HttpError);
  assert.equal(passedError.status, 400);
  assert.equal(res.body, null);
});

test('createSubmission returns 400 when payload is not an object', async () => {
  const req = { body: { type: 'demo', formName: 'demo-form', payload: 'bad' } };
  const res = createMockRes();
  let passedError = null;

  await createSubmission(req, res, (err) => {
    passedError = err;
  });

  assert.equal(passedError?.status, 400);
});
