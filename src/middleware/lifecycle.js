// Demonstrates middleware lifecycle and request-response flow.
export function requestLifecycle(req, res, next) {
  req.requestId = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
  req.startTime = Date.now();

  res.on('finish', () => {
    const durationMs = Date.now() - req.startTime;
    // eslint-disable-next-line no-console
    console.log(`[${req.requestId}] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${durationMs}ms)`);
  });

  next();
}

