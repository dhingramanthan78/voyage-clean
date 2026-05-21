import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import fs from 'fs';
import path from 'path';
import session from 'express-session';
import MongoStore from 'connect-mongo';
import { create } from 'express-handlebars';

import { healthRouter } from './routes/health.js';
import { authRouter } from './routes/auth.js';
import { formsRouter } from './routes/forms.js';
import { submissionsCrudRouter } from './routes/submissions-crud.js';
import { sessionAuthRouter } from './routes/session-auth.js';
import { viewsRouter } from './routes/views.js';
import { notFound } from './lib/httpError.js';
import { errorHandler } from './middleware/errorHandler.js';
import { passport } from './config/passport.js';
import { requestLifecycle } from './middleware/lifecycle.js';
import { dbHealth } from './config/database.js';

export function createApp(options = {}) {
  const app = express();

  app.disable('x-powered-by');

  // App-level middleware (runs for every request)
  app.use(requestLifecycle);
  app.use(morgan('dev'));
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  app.use(
    cors({
      origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : true,
      credentials: true
    })
  );

  // Session + cookie handling
  const isProd = process.env.NODE_ENV === 'production';
  const sessionConfig = {
    name: process.env.SESSION_COOKIE_NAME || 'voyage.sid',
    secret: process.env.SESSION_SECRET || process.env.JWT_SECRET || 'dev-session-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: isProd ? 'none' : 'lax',
      secure: isProd,
      maxAge: 1000 * 60 * 60 * 24
    }
  };
  if (process.env.MONGODB_URI) {
    sessionConfig.store = MongoStore.create({
      mongoUrl: process.env.MONGODB_URI,
      dbName: process.env.MONGODB_DB || 'voyage'
    });
  }
  app.use(session(sessionConfig));
  app.use(passport.initialize());
  app.use(passport.session());

  const hbs = create({
    extname: '.hbs',
    defaultLayout: false
  });
  app.engine('.hbs', hbs.engine);
  app.set('view engine', 'ejs');
  app.set('views', path.join(process.cwd(), 'backend', 'src', 'views'));

  // Convenience route so visiting http://localhost:5000/ doesn't show a 404
  app.get('/', (req, res) => {
    if (req.accepts('html')) {
      return res
        .status(200)
        .type('html')
        .send(
          [
            '<!doctype html>',
            '<html><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" />',
            '<title>Voyage Backend</title></head>',
            '<body style="font-family: system-ui, -apple-system, Segoe UI, Roboto, Arial; margin: 40px;">',
            '<h1>Voyage Backend is running</h1>',
            '<p>Try <code>/api/health</code> or <code>/api</code>.</p>',
            '<p>During development, open the React app at <code>http://localhost:3000</code>.</p>',
            '</body></html>'
          ].join('')
        );
    }

    return res.json({
      ok: true,
      message: 'Voyage backend is running',
      api: '/api'
    });
  });

  app.get('/api', (req, res) => {
    res.json({
      ok: true,
      message: 'Voyage backend API',
      routes: ['/api/health', '/api/auth/*', '/api/forms/*', '/api/submissions-crud/*', '/api/session-auth/*'],
      database: dbHealth()
    });
  });

  // Non-blocking demo
  app.get('/api/demo/non-blocking', (req, res) => {
    setTimeout(() => {
      res.json({ ok: true, mode: 'non-blocking', note: 'setTimeout callback finished' });
    }, 10);
  });

  // Blocking demo (for learning only)
  app.get('/api/demo/blocking', (req, res) => {
    const end = Date.now() + 150;
    while (Date.now() < end) {
      // intentional CPU blocking
    }
    res.json({ ok: true, mode: 'blocking', note: 'busy loop intentionally blocked the event loop' });
  });

  app.use('/api/health', healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/forms', formsRouter);
  app.use('/api/submissions-crud', submissionsCrudRouter);
  app.use('/api/session-auth', sessionAuthRouter);
  app.use('/views', viewsRouter);

  app.get('/views/hbs', (req, res) => {
    res.render('profile.hbs', {
      title: 'Voyage Handlebars View',
      user: { name: 'Voyage User', email: 'demo@voyage.com' },
      authenticated: false
    });
  });

  // Production-ish: serve React build if provided and exists.
  if (options.reactBuildDir && fs.existsSync(options.reactBuildDir)) {
    app.use(express.static(options.reactBuildDir));

    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      const indexPath = path.join(options.reactBuildDir, 'index.html');
      return res.sendFile(indexPath);
    });
  }

  app.use((req, res, next) => {
    next(notFound(`No route for ${req.method} ${req.path}`));
  });

  app.use(errorHandler);

  return app;
}

