import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { unauthorized } from './httpError.js';

const JWT_ISSUER = 'voyage-backend';

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('Missing JWT_SECRET in environment');
  }
  return secret;
}

export async function hashPassword(password) {
  const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS || 10);
  return bcrypt.hash(password, saltRounds);
}

export async function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

export function signToken(payload, options = {}) {
  const secret = getJwtSecret();
  return jwt.sign(payload, secret, {
    issuer: JWT_ISSUER,
    expiresIn: options.expiresIn || '7d'
  });
}

export function verifyToken(token) {
  const secret = getJwtSecret();
  try {
    return jwt.verify(token, secret, { issuer: JWT_ISSUER });
  } catch {
    throw unauthorized('Invalid or expired token');
  }
}

