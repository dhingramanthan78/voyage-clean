import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const backendRoot = path.resolve(__dirname, '../..');
export const repoRoot = path.resolve(backendRoot, '..');
export const dataDir = path.join(backendRoot, 'data');
export const staticPagesDir = path.join(backendRoot, 'static-pages');
export const publicDir = path.join(backendRoot, 'public');
export const reactBuildDir = path.join(repoRoot, 'build');

