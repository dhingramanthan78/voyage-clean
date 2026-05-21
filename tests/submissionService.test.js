import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateSubmissionInput,
  buildFileMetadata
} from '../src/services/submissionService.js';

test('validateSubmissionInput rejects missing fields', () => {
  const result = validateSubmissionInput({ type: 'booking' });
  assert.equal(result.ok, false);
  assert.match(result.error, /type, formName and payload/);
});

test('validateSubmissionInput rejects non-object payload', () => {
  const result = validateSubmissionInput({
    type: 'booking',
    formName: 'booking',
    payload: 'invalid'
  });
  assert.equal(result.ok, false);
});

test('validateSubmissionInput accepts valid payload', () => {
  const result = validateSubmissionInput({
    type: 'booking',
    formName: 'booking-form',
    payload: { fullName: 'Alex' }
  });
  assert.equal(result.ok, true);
  assert.equal(result.data.type, 'booking');
  assert.equal(result.data.formName, 'booking-form');
  assert.deepEqual(result.data.payload, { fullName: 'Alex' });
});

test('buildFileMetadata maps uploaded files', () => {
  const metadata = buildFileMetadata({
    passport: [{ originalname: 'passport.pdf', mimetype: 'application/pdf', size: 1200 }],
    photo: [{ originalname: 'photo.png', mimetype: 'image/png', size: 800 }]
  });

  assert.equal(metadata.passport.originalName, 'passport.pdf');
  assert.equal(metadata.passport.mimeType, 'application/pdf');
  assert.equal(metadata.photo.size, 800);
});

test('buildFileMetadata returns empty object when no files', () => {
  assert.deepEqual(buildFileMetadata(), {});
});
