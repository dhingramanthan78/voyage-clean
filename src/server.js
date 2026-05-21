import 'dotenv/config';

import http from 'http';
import fs from 'fs';
import path from 'path';
import express from 'express';

import { createApp } from './app.js';
import { staticPagesDir, publicDir, reactBuildDir } from './lib/paths.js';
import { connectDatabase } from './config/database.js';
import { createSocketServer } from './realtime/socket.js';

const app = createApp({ reactBuildDir });


app.use('/static', express.static(publicDir));

function streamHtml(res, filePath) {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  const stream = fs.createReadStream(filePath);
  stream.on('error', () => {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Failed to read file');
  });
  stream.pipe(res);
}


const server = http.createServer((req, res) => {
  try {
    if (req.method === 'GET' && req.url === '/legal/privacy') {
      const filePath = path.join(staticPagesDir, 'privacy.html');
      return streamHtml(res, filePath);
    }

    if (req.method === 'GET' && req.url === '/legal/terms') {
      const filePath = path.join(staticPagesDir, 'terms.html');
      return streamHtml(res, filePath);
    }

    // All other requests go to Express
    return app(req, res);
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: 'Unhandled server error' }));
  }
});

const port = Number(process.env.PORT || 5000);
connectDatabase()
  .then((state) => {
    // eslint-disable-next-line no-console
    console.log('Database connection:', state);
  })
  .catch((err) => {
    // eslint-disable-next-line no-console
    console.error('Database connection failed:', err.message);
  })
  .finally(() => {
    server.listen(port, () => {
      // eslint-disable-next-line no-console
      console.log(`Voyage backend listening on http://localhost:${port}`);
    });
  });

const io = createSocketServer(server);
app.set('io', io);

process.on('unhandledRejection', (reason) => {
  // eslint-disable-next-line no-console
  console.error('unhandledRejection', reason);
});

process.on('uncaughtException', (err) => {
  // eslint-disable-next-line no-console
  console.error('uncaughtException', err);
});

