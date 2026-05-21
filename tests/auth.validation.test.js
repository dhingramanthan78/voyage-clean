import test from 'node:test';
import assert from 'node:assert/strict';

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function validateRegisterBody(body = {}) {
  const emailNorm = normalizeEmail(body.email);
  const details = {};

  if (!body.name || !String(body.name).trim()) details.name = 'Name is required';
  if (!emailNorm) details.email = 'Email is required';
  if (!body.password || String(body.password).length < 6) {
    details.password = 'Password must be at least 6 characters';
  }
  if (!body.gender) details.gender = 'Gender is required';
  if (!body.phone) details.phone = 'Phone is required';
  if (!body.age) details.age = 'Age is required';
  if (body.terms !== true) details.terms = 'Terms must be accepted';

  return { ok: Object.keys(details).length === 0, details, emailNorm };
}

test('normalizeEmail lowercases and trims', () => {
  assert.equal(normalizeEmail('  Test@Mail.COM '), 'test@mail.com');
});

test('validateRegisterBody rejects incomplete payload', () => {
  const result = validateRegisterBody({ email: 'a@b.com', password: '123456' });
  assert.equal(result.ok, false);
  assert.ok(result.details.name);
  assert.ok(result.details.gender);
  assert.ok(result.details.terms);
});

test('validateRegisterBody accepts valid payload', () => {
  const result = validateRegisterBody({
    name: 'Alex',
    email: 'Alex@Voyage.com',
    password: 'secret12',
    gender: 'male',
    phone: '9999999999',
    age: 22,
    terms: true
  });
  assert.equal(result.ok, true);
  assert.equal(result.emailNorm, 'alex@voyage.com');
});
