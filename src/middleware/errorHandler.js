import { HttpError } from '../lib/httpError.js';

export function errorHandler(err, req, res, next) {
  // eslint-disable-next-line no-unused-vars
  const _next = next;

  if (err?.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'File too large. Maximum size is 5 MB.' });
  }
  if (err?.message?.includes('Only JPEG, PNG, and PDF files are allowed')) {
    return res.status(400).json({ error: err.message });
  }

  const status = err instanceof HttpError ? err.status : 500;

  const payload = {
    error: err?.message || 'Internal Server Error'
  };

  if (err instanceof HttpError && err.details) {
    payload.details = err.details;
  }

  if (process.env.NODE_ENV !== 'production' && !(err instanceof HttpError)) {
    payload.stack = err?.stack;
  }

  res.status(status).json(payload);
}

