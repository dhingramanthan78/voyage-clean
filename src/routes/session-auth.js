import { Router } from 'express';
import { passport } from '../config/passport.js';
import { unauthorized } from '../lib/httpError.js';

export const sessionAuthRouter = Router();

sessionAuthRouter.post('/login', (req, res, next) => {
  passport.authenticate('local', (err, user, info) => {
    if (err) return next(err);
    if (!user) return next(unauthorized(info?.message || 'Invalid credentials'));
    return req.session.regenerate((regenErr) => {
      if (regenErr) return next(regenErr);
      return req.logIn(user, (loginErr) => {
        if (loginErr) return next(loginErr);
        return res.json({ ok: true, user, sessionId: req.sessionID });
      });
    });
  })(req, res, next);
});

sessionAuthRouter.post('/logout', (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    req.session.destroy(() => {
      res.clearCookie('connect.sid');
      res.json({ ok: true, message: 'Logged out' });
    });
  });
});

sessionAuthRouter.get('/me', (req, res, next) => {
  if (!req.isAuthenticated()) return next(unauthorized('Not logged in (session)'));
  return res.json({ ok: true, user: req.user });
});

