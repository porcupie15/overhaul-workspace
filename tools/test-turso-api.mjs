// Run the existing API/access checks against a real local libSQL client,
// retaining their independent SQLite assertions and all existing migrations.
import { readFileSync, writeFileSync, mkdirSync, unlinkSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
process.chdir(root);
mkdirSync('.sites-runtime', { recursive: true });
let source = readFileSync('tests/api.mjs', 'utf8');
const fixture = /^const db=\{prepare:sql=>new Statement\(sql\),batch:async stmts=>.*\};$/m;
if (!fixture.test(source)) throw new Error('API fixture changed; update the libSQL test runner.');
const file = `.sites-runtime/turso-api-${process.pid}.sqlite`;
source = source.replace("new DatabaseSync(':memory:')", `new DatabaseSync(${JSON.stringify(file)})`);
source = source.replace(fixture, `const tursoClient = createClient({url:${JSON.stringify('file:' + file)},intMode:'number'});\nconst db=createD1CompatibleDatabase(tursoClient);\nprocess.on('exit',()=>{tursoClient.close();native.close();});`);
source = `import {createClient} from '@libsql/client';\nimport {createD1CompatibleDatabase} from '../lib/turso-database.mjs';\n${source}`;
const script = `tests/.turso-api-${process.pid}.mjs`;
try {
  writeFileSync(script, source);
  const result = spawnSync(process.execPath, [script], { stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exitCode = result.status || 1;
} finally {
  for (const path of [script, file, file + '-shm', file + '-wal']) {
    try { unlinkSync(path); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
}
