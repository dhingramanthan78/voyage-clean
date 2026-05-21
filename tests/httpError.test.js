import test from 'node:test';
import assert from 'node:assert/strict';
import { HttpError, badRequest, notFound, unauthorized } from '../src/lib/httpError.js';

test('HttpError stores status and details', () => {
  const err = new HttpError(422, 'Invalid', { field: 'email' });
  assert.equal(err.status, 422);
  assert.equal(err.message, 'Invalid');
  assert.deepEqual(err.details, { field: 'email' });
});

test('badRequest returns 400 HttpError', () => {
  const err = badRequest('Validation failed', { email: 'required' });
  assert.equal(err.status, 400);
  assert.equal(err.details.email, 'required');
});

test('notFound returns 404 HttpError', () => {
  assert.equal(notFound('Missing').status, 404);
});

test('unauthorized returns 401 HttpError', () => {
  assert.equal(unauthorized().status, 401);
});
