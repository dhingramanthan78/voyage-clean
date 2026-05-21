import { prisma } from '../lib/prisma.js';

let isConnected = false;

export async function connectDatabase() {
  const uri = process.env.DATABASE_URL || process.env.MONGODB_URI;
  if (!uri) {
    return { connected: false, reason: 'DATABASE_URL not set' };
  }

  if (isConnected) return { connected: true, provider: 'mongodb' };

  await prisma.$connect();
  isConnected = true;
  return { connected: true, provider: 'mongodb' };
}

export function dbHealth() {
  return {
    provider: 'mongodb',
    connected: isConnected
  };
}

// Backward-compatible alias used by existing imports.
export const connectMongo = connectDatabase;
export const mongoHealth = dbHealth;
