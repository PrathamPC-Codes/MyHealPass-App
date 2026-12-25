/*
 * Puts the hash of every inline script this app ships into each page's
 * Content Security Policy, after the build.
 *
 * Why not the easy way: Next.js hydrates through inline scripts, so a policy
 * that refuses inline scripts leaves the paste box dead — measured, not
 * guessed: every page loaded, no errors, and the box would not respond.
 * The usual answer is to add 'unsafe-inline', which permits ANY inline script,
 * including one an attacker injects. That is the exact thing this policy
 * exists to refuse, so it would be decoration.
 *
 * The other usual answer is a nonce, which needs a server to mint one per
 * request. This app is static files on a host that runs no code of ours, so
 * there is no such moment.
 *
 * That leaves hashes. Each inline script the build produced is hashed here and
 * named in that page's policy. A script the build did not produce matches no
 * hash and does not run. Because the hashes are per page and change whenever
 * the build changes, this runs after every build and before anything ships.
 */
import {createHash} from 'node:crypto';
import {readdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join, sep as require$sep} from 'node:path';

const OUT = 'out';
const MARKER = 'http-equiv="Content-Security-Policy"';

const html = (dir) =>
  readdirSync(dir, {withFileTypes: true}).flatMap((e) => {
    const full = join(dir, e.name);
    return e.isDirectory() ? html(full) : full.endsWith('.html') ? [full] : [];
  });

/*
 * Pages Next.js generates for itself, which do not pass through this app's
 * layout and so carry no policy. Each was checked: they load only scripts from
 * this origin, hold no inline script and show no text a visitor supplied, so
 * there is nothing on them for a policy to refuse. They are named here rather
 * than skipped by a pattern, so that a NEW page without a policy still fails.
 */
const WITHOUT_POLICY = new Set([
  'out/404.html',
  'out/404/index.html',
  'out/_not-found/index.html'
]);

const files = html(OUT);
let sealed = 0;
let hashes = 0;
let alreadySealed = 0;
const missing = [];

for (const file of files) {
  const text = readFileSync(file, 'utf8');
  if (!text.includes(MARKER)) {
    if (!WITHOUT_POLICY.has(file.split(require$sep).join('/'))) missing.push(file);
    continue;
  }

  // An inline script is one with no src. Its hash covers the text exactly as
  // it appears between the tags, which is what a browser hashes.
  const found = new Set();
  for (const m of text.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) {
    const body = m[1];
    if (!body) continue;
    found.add(`'sha256-${createHash('sha256').update(body, 'utf8').digest('base64')}'`);
  }

  const scriptSrc = ["'self'", ...found].join(' ');
  const next = text.replace(
    new RegExp(`(${MARKER} content=")([^"]*)(")`),
    /*
     * Any script-src already there is dropped before the new one is written.
     * Without this, sealing a build twice leaves two script-src directives in
     * one policy; the browser ignores the duplicate and keeps the first, so
     * nothing breaks, but the page then carries a policy that contradicts
     * itself and logs an error in every console that opens it. A check that
     * leaves rubbish behind is a check people stop believing.
     */
    (_all, head, policy, tail) =>
      `${head}${policy.replace(/;\s*script-src[^;"]*/g, '')}; script-src ${scriptSrc}${tail}`
  );

  if (next !== text) {
    writeFileSync(file, next);
    sealed += 1;
    hashes += found.size;
  } else {
    /*
     * Byte for byte what is already on disk, which is what sealing an
     * already-sealed build should produce. Counted separately because
     * reporting it as "Sealed 0 pages" reads as a failure — it stopped work
     * for several minutes while this was checked — when it is the opposite:
     * it is the proof that re-sealing changes nothing.
     */
    alreadySealed += 1;
    hashes += found.size;
  }
}

if (missing.length) {
  console.error(`\n  ${missing.length} page(s) carry no policy to seal:`);
  for (const f of missing.slice(0, 5)) console.error(`    ${f}`);
  console.error('  Every page must ship the policy, or it protects only some of them.\n');
  process.exit(1);
}

if (sealed === 0 && alreadySealed > 0) {
  console.log(`  ${alreadySealed} pages were already sealed, with ${hashes} inline script hashes; nothing changed.`);
} else {
  console.log(`  Sealed ${sealed} pages; ${hashes} inline script hashes named.` +
    (alreadySealed ? ` ${alreadySealed} were already sealed.` : ''));
}
