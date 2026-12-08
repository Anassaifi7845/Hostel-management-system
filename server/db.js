import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSeed } from './seed.js';

const here = path.dirname(fileURLToPath(import.meta.url));

export const DATA_DIR = path.join(here, 'data');
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
export const DB_FILE = path.join(DATA_DIR, 'db.json');

let cache = null;

export function ensureDirs() {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

/** Read the whole database. Seeds a demo database on first run. */
export function readDb() {
  if (cache) return cache;
  ensureDirs();

  if (!fs.existsSync(DB_FILE)) {
    cache = buildSeed();
    writeDb(cache);
    return cache;
  }

  try {
    cache = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch {
    // A corrupt file must not take the whole server down: move it aside and reseed.
    const backup = `${DB_FILE}.corrupt-${Date.now()}`;
    fs.renameSync(DB_FILE, backup);
    cache = buildSeed();
    writeDb(cache);
    console.warn(`[db] unreadable db.json moved to ${backup}; reseeded demo data.`);
  }
  return cache;
}

/** Write atomically so a crash mid-write cannot truncate the database. */
export function writeDb(db) {
  cache = db;
  ensureDirs();
  const tmp = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmp, DB_FILE);
}

/** Read-modify-write helper. The mutator receives the live db object. */
export function mutate(fn) {
  const db = readDb();
  const result = fn(db);
  db.meta.updatedAt = new Date().toISOString();
  writeDb(db);
  return result;
}
