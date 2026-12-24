/*
 * Watches what a page costs a patient to open.
 *
 * Written because of a real incident, not a guess. This app once shipped 425 KB
 * of fonts per page — 69% of the page — against the website's 217 KB for more
 * Devanagari on screen. It was found by hand, by comparing the two builds, and
 * nothing would have caught it. The cause was next/font's `preload`, which
 * defaults to true and preloads every weight of every subset, overriding the
 * unicode-range gating that is supposed to keep Devanagari off an English page.
 *
 * So this watches the two things that actually went wrong:
 *
 *   Font preload tags. There should be none. A font this app preloads is one
 *   it has decided to download before knowing whether the page needs it, which
 *   is exactly how 425 KB happened. This is the check that would have caught
 *   it, and a byte budget would not have been.
 *
 *   Script weight, gzipped. Measured from the files each page references, so
 *   this runs anywhere and needs no browser. Compressed, because that is what
 *   a patient on a mobile connection actually waits for.
 *
 * Fonts are not given a byte budget. Devanagari faces are legitimately larger
 * than Latin ones, so a budget either has to be loose enough to be useless on
 * the English pages or tight enough to be wrong on the Hindi and Marathi ones.
 * The preload rule covers the failure that happened; a number would not.
 */
import {gzipSync} from 'node:zlib';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';

const OUT = 'out';

// 155 KB gzipped today. The ceiling leaves room to add a page without a fight
// and still refuses a careless import that doubles it.
// 152 KB gzipped today, measured against what a real browser pulled from the
// live site: 154 KB, the difference being HTTP overhead. The website's target
// is 150 KB, so this app is a little over it and that is recorded rather than
// hidden. The ceiling leaves room to add a page without a fight and still
// refuses a careless import that doubles it.
const SCRIPT_CEILING_KB = 170;

const PAGES = ['en', 'en/reports/new', 'en/signup', 'hi', 'hi/reports/new', 'mr', 'mr/reports/new'];

let failed = 0;
const fail = (m) => { console.error(`    FAIL  ${m}`); failed += 1; };

const gzKb = (file) => {
  const path = join(OUT, file.replace(/^\/MyHealPass-App\//, '').replace(/^\//, ''));
  if (!existsSync(path)) return 0;
  return gzipSync(readFileSync(path)).length / 1024;
};

console.log(`  ${'page'.padEnd(18)} ${'scripts(gz)'.padStart(12)} ${'font preloads'.padStart(14)}`);
console.log('  ' + '-'.repeat(48));

for (const page of PAGES) {
  const file = join(OUT, page, 'index.html');
  if (!existsSync(file)) { fail(`${page}: no page was built`); continue; }
  const html = readFileSync(file, 'utf8');

  // A noModule script is the legacy fallback: every browser that supports
  // modules skips it. Counting it put this check 38 KB above what a browser
  // actually downloads, which would have been read as the app being too heavy
  // rather than the measurement being wrong.
  let scripts = 0;
  for (const m of html.matchAll(/<script[^>]+src="([^"]+)"[^>]*>/g)) {
    if (/\bnoModule\b/.test(m[0])) continue;
    scripts += gzKb(m[1]);
  }

  // Any <link rel="preload" as="font"> at all. The count is the finding.
  const preloads = [...html.matchAll(/<link[^>]+rel="preload"[^>]*>/g)]
    .filter((m) => /as="font"/.test(m[0])).length;

  const over = scripts > SCRIPT_CEILING_KB;
  if (over) fail(`${page}: scripts are ${scripts.toFixed(0)} KB gzipped, over the ${SCRIPT_CEILING_KB} KB ceiling`);
  if (preloads > 0) {
    fail(`${page}: ${preloads} font preload tag(s). Fonts must not be preloaded — see the comment in this file.`);
  }

  console.log(`  ${page.padEnd(18)} ${scripts.toFixed(0).padStart(9)} KB ${String(preloads).padStart(14)}`);
}

console.log();
if (failed) {
  console.error(`  ${failed} failure(s).\n`);
  process.exit(1);
}
console.log(`  Every page is under ${SCRIPT_CEILING_KB} KB of script, and no page preloads a font.\n`);
