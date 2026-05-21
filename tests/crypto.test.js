import test from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, verifyPassword, signToken, verifyToken } from '../src/lib/crypto.js';

test('hashPassword and verifyPassword round-trip', async () => {
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-for-unit-tests';
  const hash = await hashPassword('secret123');
  assert.notEqual(hash, 'secret123');
  assert.equal(await verifyPassword('secret123', hash), true);
  assert.equal(await verifyPassword('wrong', hash), false);
});

test('signToken and verifyToken round-trip', () => {
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-for-unit-tests';
  const token = signToken({ sub: 'user-1', email: 'demo@voyage.com' });
  const payload = verifyToken(token);
  assert.equal(payload.sub, 'user-1');
  assert.equal(payload.email, 'demo@voyage.com');
});

test('verifyToken rejects tampered token', () => {
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-for-unit-tests';
  const token = signToken({ sub: 'user-1' });
  assert.throws(() => verifyToken(`${token}x`), (err) => err.status === 401);
});
