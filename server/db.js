import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';

const { Pool } = pg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

let pool = null;

function resolveConnectionString(uri) {
  const conn = uri || process.env.DATABASE_URL || '';
  if (!conn) {
    throw new Error('DATABASE_URL is not set. Add your Supabase Postgres connection string to .env.');
  }
  return conn;
}

function shouldUseSsl(conn) {
  if (process.env.PGSSL === 'disable') return false;
  return !/localhost|127\.0\.0\.1/.test(conn) || /sslmode=require/i.test(conn);
}

export function getPool(uri) {
  if (pool) return pool;
  const connectionString = resolveConnectionString(uri);
  pool = new Pool({
    connectionString,
    ssl: shouldUseSsl(connectionString) ? { rejectUnauthorized: false } : false,
    max: process.env.VERCEL ? 3 : 10
  });
  return pool;
}

export async function query(text, params = []) {
  return getPool().query(text, params);
}

export async function ensureSchema() {
  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await getPool().query(sql);
}

export async function connectDb(uri) {
  const p = getPool(uri);
  await p.query('SELECT 1');
  await ensureSchema();
  return p;
}

export async function closeDb() {
  if (pool) {
    const p = pool;
    pool = null;
    await p.end();
  }
}
