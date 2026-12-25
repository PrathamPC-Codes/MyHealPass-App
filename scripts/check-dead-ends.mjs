/*
 * Refuses a page whose own content leads nowhere.
 *
 * This was measured, not imagined. On the live site, 12 of 18 pages had no
 * link inside <main> to anywhere else in this app: all three home pages, and
 * every "not open yet" placeholder. Two pages worked perfectly well behind
 * them and a visitor was never told. Every other check passed — one <h1>, no
 * errors, no policy violations, every address resolving — because none of them
 * asks the only question that matters to someone who has just arrived: from
 * here, where can I go?
 *
 * Only links inside <main> count. The header and footer carry a logo and a
 * language switcher on every page; counting those would call every page
 * connected and prove nothing.
 */
import {readFileSync, readdirSync, statSync} from 'node:fs';
import {join, relative, posix} from 'node:path';

const OUT = 'out';

/* Redirect shims: one script, no content, nothing to lead anywhere. */
const SHIMS = new Set([
  'index.html', 'signup/index.html', 'login/index.html',
  'reports/new/index.html', 'doctors/index.html'
]);
const NOT_OURS = new Set(['404.html', '404/index.html', '_not-found/index.html']);

let failed = 0;
const fail = (m) => { console.error(`    FAIL  ${m}`); failed += 1; };

const pages = [];
(function walk(dir) {
  for (const e of readdirSync(dir)) {
    const full = join(dir, e);
    if (statSync(full).isDirectory()) walk(full);
    else if (e.endsWith('.html')) pages.push(relative(OUT, full));
  }
})(OUT);

let checked = 0;
for (const page of pages.sort()) {
  if (SHIMS.has(page) || NOT_OURS.has(page)) continue;
  checked += 1;
  const html = readFileSync(join(OUT, page), 'utf8');

  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1];
  if (main === undefined) { fail(`${page}: has no <main>, so it has no content of its own`); continue; }

  // The page's own address, as a browser would see it.
  const here = '/' + page.replace(/index\.html$/, '');

  const onward = new Set();
  for (const m of main.matchAll(/<a\b[^>]*\bhref="([^"]*)"/g)) {
    const href = m[1];
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) continue;
    if (/^https?:\/\//i.test(href)) continue;          // another site, not a way deeper into this one
    // Resolve as a browser would, then drop any basePath so pages compare.
    const abs = href.startsWith('/') ? href : posix.resolve(posix.dirname(here), href) + '/';
    const bare = abs.replace(/^\/MyHealPass-App/, '');
    if (bare.replace(/\/+$/, '') !== here.replace(/\/+$/, '')) onward.add(bare);
  }

  if (onward.size === 0) {
    fail(`${page}: nothing in its content leads anywhere else in this app`);
  }
}

console.log();
if (checked === 0) fail('no pages were checked, so this proved nothing');
if (failed) {
  console.error(`  ${failed} page(s) of ${checked} leave a visitor with nowhere to go.\n`);
  process.exit(1);
}
console.log(`  ${checked} pages: every one leads somewhere else in the app.\n`);
