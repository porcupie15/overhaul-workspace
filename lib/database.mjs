import { createClient } from '@libsql/client/web';
import { createD1CompatibleDatabase } from './turso-database.mjs';

// A stable underlying identity preserves the existing per-database dashboard
// cache. Recreate it on credential rotation, without logging any secret.
let current;
export function applicationDatabase(env) {
  const provider = env.DATABASE_PROVIDER || 'd1';
  if (provider === 'd1') return { db: env.DB, provider };
  if (provider !== 'turso') throw new Error('Unsupported database provider.');
  const url = env.TURSO_DATABASE_URL;
  const token = env.TURSO_AUTH_TOKEN;
  if (!url || !token) throw new Error('Turso connection settings are missing.');
  const parsed = new URL(url);
  if (!['libsql:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password || parsed.search || parsed.hash) {
    throw new Error('Turso requires a secure database URL without embedded credentials.');
  }
  if (!current || current.url !== url || current.token !== token) {
    current = { url, token, db: createD1CompatibleDatabase(createClient({ url, authToken: token, intMode: 'number' })) };
  }
  return { db: current.db, provider };
}
