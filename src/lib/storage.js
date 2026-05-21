import fs from 'fs/promises';
import path from 'path';
import { dataDir } from './paths.js';

async function ensureDir(dirPath) {
  await fs.mkdir(dirPath, { recursive: true });
}

async function fileExists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

export function dataPath(...parts) {
  return path.join(dataDir, ...parts);
}

export async function readJson(filePath, fallback) {
  if (!(await fileExists(filePath))) return fallback;
  const raw = await fs.readFile(filePath, 'utf8');
  if (!raw.trim()) return fallback;
  return JSON.parse(raw);
}

export async function writeJsonAtomic(filePath, value) {
  await ensureDir(path.dirname(filePath));
  const tmp = `${filePath}.tmp`;
  const raw = JSON.stringify(value, null, 2);
  await fs.writeFile(tmp, raw, 'utf8');
  await fs.rename(tmp, filePath);
}

