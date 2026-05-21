import { Router } from 'express';
import crypto from 'crypto';
import { badRequest, unauthorized } from '../lib/httpError.js';
import { dataPath, readJson, writeJsonAtomic } from '../lib/storage.js';
import { hashPassword, signToken, verifyPassword, verifyToken } from '../lib/crypto.js';
import { prisma } from '../lib/prisma.js';
import { sendEmail } from '../lib/emailNotifications.js';

export const authRouter = Router();

const usersFile = dataPath('users.json');
const AUTH_COOKIE_NAME = process.env.AUTH_COOKIE_NAME || 'voyage_auth';
const RESET_TOKEN_TTL_MS = Number(process.env.RESET_TOKEN_TTL_MS || 1000 * 60 * 30);

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function publicUser(user) {
  const { passwordHash, ...rest } = user;
  return rest;
}

function getCookieOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    sameSite: isProd ? 'none' : 'lax',
    secure: isProd,
    maxAge: 1000 * 60 * 60 * 24 * 7
  };
}

function getTokenFromRequest(req) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme === 'Bearer' && token) return token;
  const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];
  return cookieToken || null;
}

authRouter.post('/register', async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      gender,
      phone,
      age,
      terms
    } = req.body || {};

    const emailNorm = normalizeEmail(email);

    const details = {};
    if (!name || !String(name).trim()) details.name = 'Name is required';
    if (!emailNorm) details.email = 'Email is required';
    if (!password || String(password).length < 6) details.password = 'Password must be at least 6 characters';
    if (!gender) details.gender = 'Gender is required';
    if (!phone) details.phone = 'Phone is required';
    if (!age) details.age = 'Age is required';
    if (terms !== true) details.terms = 'Terms must be accepted';

    if (Object.keys(details).length) {
      throw badRequest('Validation failed', details);
    }

    const users = await readJson(usersFile, []);
    if (users.some((u) => u.email === emailNorm)) {
      throw badRequest('Email already registered', { email: 'Email already registered' });
    }

    const now = new Date().toISOString();
    const user = {
      id: crypto.randomUUID(),
      name: String(name).trim(),
      email: emailNorm,
      gender: String(gender),
      phone: String(phone),
      age: Number(age),
      termsAccepted: Boolean(terms),
      createdAt: now,
      passwordHash: await hashPassword(String(password))
    };

    users.push(user);
    await writeJsonAtomic(usersFile, users);

    // Persist to MongoDB via Prisma (if connected), for Passport/session auth demo.
    try {
      await prisma.user.upsert({
        where: { email: emailNorm },
        update: {},
        create: {
          name: user.name,
          email: user.email,
          passwordHash: user.passwordHash,
          role: 'user'
        }
      });
    } catch {
      // Keep file-based flow working even when Mongo is unavailable.
    }

    const token = signToken({ sub: user.id, email: user.email, name: user.name });
    res.cookie(AUTH_COOKIE_NAME, token, getCookieOptions());

    res.status(201).json({
      ok: true,
      token,
      user: publicUser(user)
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    const emailNorm = normalizeEmail(email);

    if (!emailNorm || !password) {
      throw badRequest('Email and password are required');
    }

    let user = null;

    // Prefer Mongo user when available, fallback to JSON-file user.
    try {
      const mongoUser = await prisma.user.findUnique({ where: { email: emailNorm } });
      if (mongoUser) {
        const mongoOk = await verifyPassword(String(password), mongoUser.passwordHash);
        if (mongoOk) {
          user = {
            id: mongoUser.id,
            name: mongoUser.name,
            email: mongoUser.email,
            role: mongoUser.role
          };
        }
      }
    } catch {
      // Ignore and fallback.
    }

    if (!user) {
      const users = await readJson(usersFile, []);
      const fileUser = users.find((u) => u.email === emailNorm);
      if (!fileUser) throw unauthorized('Invalid email or password');
      const ok = await verifyPassword(String(password), fileUser.passwordHash);
      if (!ok) throw unauthorized('Invalid email or password');
      user = fileUser;
    }

    const token = signToken({ sub: user.id, email: user.email, name: user.name });
    res.cookie(AUTH_COOKIE_NAME, token, getCookieOptions());

    res.json({
      ok: true,
      token,
      user: publicUser(user)
    });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/me', async (req, res, next) => {
  try {
    const token = getTokenFromRequest(req);
    if (!token) throw unauthorized('Missing auth token');

    const payload = verifyToken(token);
    const users = await readJson(usersFile, []);
    const user = users.find((u) => u.id === payload.sub);
    if (!user) throw unauthorized('User not found');

    res.json({ ok: true, user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/logout', (req, res) => {
  res.clearCookie(AUTH_COOKIE_NAME, getCookieOptions());
  res.json({ ok: true, message: 'Logged out' });
});

authRouter.post('/forgot-password', async (req, res, next) => {
  try {
    const emailNorm = normalizeEmail(req.body?.email);
    if (!emailNorm) {
      throw badRequest('Email is required', { email: 'Email is required' });
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);

    let foundUser = null;
    try {
      const mongoUser = await prisma.user.findUnique({ where: { email: emailNorm } });
      if (mongoUser) {
        await prisma.user.update({
          where: { id: mongoUser.id },
          data: {
            resetPasswordTokenHash: tokenHash,
            resetPasswordExpiresAt: expiresAt,
            resetPasswordRequestedAt: new Date()
          }
        });
        foundUser = {
          email: mongoUser.email,
          name: mongoUser.name
        };
      }
    } catch {
      // fallback continues below
    }

    if (!foundUser) {
      const users = await readJson(usersFile, []);
      const userIdx = users.findIndex((u) => u.email === emailNorm);
      if (userIdx >= 0) {
        users[userIdx].resetPasswordTokenHash = tokenHash;
        users[userIdx].resetPasswordExpiresAt = expiresAt.toISOString();
        users[userIdx].resetPasswordRequestedAt = new Date().toISOString();
        await writeJsonAtomic(usersFile, users);
        foundUser = {
          email: users[userIdx].email,
          name: users[userIdx].name
        };
      }
    }

    // Do not leak whether email exists.
    if (!foundUser) {
      return res.json({
        ok: true,
        message: 'If the account exists, reset email has been sent.',
        ...(process.env.NODE_ENV !== 'production'
          ? { debug: { accountMatched: false, emailDelivery: 'skipped' } }
          : {})
      });
    }

    const appBaseUrl = (process.env.APP_BASE_URL || process.env.CORS_ORIGIN || 'http://localhost:3000')
      .split(',')[0]
      .trim();
    const resetUrl = `${appBaseUrl}/reset-password?token=${rawToken}`;
    const mailResult = await sendEmail({
      to: foundUser.email,
      subject: 'Reset your Voyage password',
      text:
        `Hi ${foundUser.name || 'there'},\n\n` +
        `You requested a password reset. Click this link to set a new password:\n${resetUrl}\n\n` +
        `This link expires in 30 minutes. If you did not request this, ignore this email.\n\nVoyage Team`
    });

    return res.json({
      ok: true,
      message: 'If the account exists, reset email has been sent.',
      ...(process.env.NODE_ENV !== 'production'
        ? {
            debug: {
              accountMatched: true,
              emailDelivery: mailResult.success ? 'sent' : 'failed',
              mailError: mailResult.success ? null : (mailResult.reason || 'Unknown mail error')
            }
          }
        : {})
    });
  } catch (err) {
    return next(err);
  }
});

authRouter.post('/reset-password', async (req, res, next) => {
  try {
    const token = String(req.body?.token || '').trim();
    const password = String(req.body?.password || '');
    if (!token) throw badRequest('Reset token is required', { token: 'Token is required' });
    if (password.length < 6) throw badRequest('Password must be at least 6 characters', { password: 'Too short' });

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const now = new Date();

    let resetDone = false;

    try {
      const mongoUser = await prisma.user.findFirst({
        where: {
          resetPasswordTokenHash: tokenHash,
          resetPasswordExpiresAt: { gt: now }
        }
      });
      if (mongoUser) {
        await prisma.user.update({
          where: { id: mongoUser.id },
          data: {
            passwordHash: await hashPassword(password),
            resetPasswordTokenHash: null,
            resetPasswordExpiresAt: null,
            resetPasswordRequestedAt: null
          }
        });
        resetDone = true;
      }
    } catch {
      // fallback continues below
    }

    if (!resetDone) {
      const users = await readJson(usersFile, []);
      const idx = users.findIndex((u) => {
        const expiresAt = u.resetPasswordExpiresAt ? new Date(u.resetPasswordExpiresAt) : null;
        return u.resetPasswordTokenHash === tokenHash && expiresAt && expiresAt > now;
      });
      if (idx >= 0) {
        users[idx].passwordHash = await hashPassword(password);
        users[idx].resetPasswordTokenHash = null;
        users[idx].resetPasswordExpiresAt = null;
        users[idx].resetPasswordRequestedAt = null;
        await writeJsonAtomic(usersFile, users);
        resetDone = true;
      }
    }

    if (!resetDone) throw unauthorized('Invalid or expired reset token');
    return res.json({ ok: true, message: 'Password reset successful' });
  } catch (err) {
    return next(err);
  }
});

