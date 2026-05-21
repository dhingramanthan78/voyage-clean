import http from 'http';
import url from 'url';

/**
 * Pure Node.js HTTP module example server (no Express).
 * Demonstrates: endpoints, routing, query params, JSON body parsing, response methods, and error handling.
 */

function sendJson(res, status, data) {
  const payload = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload)
  });
  res.end(payload);
}

function sendText(res, status, text) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(text);
}

async function readJsonBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw.trim()) return null;
  return JSON.parse(raw);
}

const server = http.createServer(async (req, res) => {
  try {
    const parsed = url.parse(req.url, true);

    // Routing methods + route paths
    if (req.method === 'GET' && parsed.pathname === '/health') {
      return sendJson(res, 200, { ok: true, time: new Date().toISOString() });
    }

    // Route parameters (simple: /hello/:name)
    if (req.method === 'GET' && parsed.pathname?.startsWith('/hello/')) {
      const name = decodeURIComponent(parsed.pathname.slice('/hello/'.length) || 'there');
      return sendText(res, 200, `Hello ${name}`);
    }

    // POST JSON endpoint
    if (req.method === 'POST' && parsed.pathname === '/echo') {
      const body = await readJsonBody(req);
      return sendJson(res, 200, { ok: true, youSent: body, query: parsed.query });
    }

    return sendJson(res, 404, { error: `No route for ${req.method} ${parsed.pathname}` });
  } catch (err) {
    return sendJson(res, 500, { error: 'Server error', message: err?.message });
  }
});

const port = Number(process.env.HTTP_ONLY_PORT || 5050);
server.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`HTTP-only demo listening on http://localhost:${port}`);
});

