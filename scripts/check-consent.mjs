/*
 * Holds the consent guarantee in place.
 *
 * Two things are checked, because the guarantee has two halves:
 *   1. A Consent cannot be written by hand. Code that tries must FAIL to
 *      compile. A test that only proves the good path works would pass just as
 *      happily if the type were loosened to a plain object.
 *   2. No file outside lib/consent.ts casts its way to a Consent. TypeScript
 *      allows `as unknown as Consent` anywhere, so the type alone cannot stop
 *      someone who means it. This makes that act visible instead.
 */
import {spawnSync} from 'node:child_process';
import {mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

let failed = 0;
const bad = (m) => { console.error(`    FAIL  ${m}`); failed += 1; };

// ---- 1. forging a Consent must not compile -------------------------------
const dir = mkdtempSync(join(tmpdir(), 'consent-'));
const forgeries = {
  'literal.ts': `import type {Consent} from '../lib/consent';
const c: Consent = {at: '2026-01-01T00:00:00Z', wording: 'anything'};
export default c;`,
  'empty.ts': `import type {Consent} from '../lib/consent';
const c: Consent = {} as {at: string; wording: string};
export default c;`,
  'bare-string.ts': `import type {SendableReport} from '../lib/consent';
const r: SendableReport = {text: 'Haemoglobin 9.2 g/dL', consent: 'yes'};
export default r;`
};

for (const [name, source] of Object.entries(forgeries)) {
  const file = join(dir, name);
  writeFileSync(file, source.replace(/\.\.\/lib\/consent/g, join(process.cwd(), 'lib/consent').replace(/\\/g, '/')));
  const run = spawnSync('npx', ['tsc', '--noEmit', '--strict', '--skipLibCheck', file],
    {encoding: 'utf8'});
  if (run.status === 0) {
    bad(`${name}: a Consent was forged and the compiler accepted it`);
  } else {
    console.log(`    ok    ${name.padEnd(16)} refused by the compiler`);
  }
}
rmSync(dir, {recursive: true, force: true});

// ---- 2. nobody casts their way past it -----------------------------------
const walk = (d) => readdirSync(d, {withFileTypes: true}).flatMap((e) => {
  const full = join(d, e.name);
  if (e.name === 'node_modules' || e.name === '.next' || e.name === 'out') return [];
  return e.isDirectory() ? walk(full) : /\.tsx?$/.test(full) ? [full] : [];
});

const casts = [];
for (const file of walk('.')) {
  if (file.split(/[\\/]/).join('/').endsWith('lib/consent.ts')) continue;
  const text = readFileSync(file, 'utf8');
  if (/as\s+(?:unknown\s+as\s+)?Consent\b/.test(text)) casts.push(file);
}
if (casts.length) {
  bad(`a Consent is cast into existence outside lib/consent.ts: ${casts.join(', ')}`);
} else {
  console.log('    ok    no file casts its way to a Consent');
}

console.log();
if (failed) {
  console.error(`  ${failed} failure(s): consent is not enforced.\n`);
  process.exit(1);
}
console.log('  Consent cannot be forged by hand, and nothing casts around it.\n');
