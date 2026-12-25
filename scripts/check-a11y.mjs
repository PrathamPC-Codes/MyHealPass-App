/*
 * Checks the structure of every page this app actually serves.
 *
 * The website has had this check since W11; the app has not, and the app is
 * the half with a form in it. A patient using a screen reader meets a textarea
 * on the paste page, and whether that textarea is announced at all is decided
 * by markup that renders perfectly well while being unusable. Nothing here
 * replaces a person with a screen reader. It catches the mistakes that are
 * invisible on screen, which is the class of mistake that ships.
 */
import {readFileSync, readdirSync, statSync} from 'node:fs';
import {join, relative} from 'node:path';

const OUT = 'out';

/*
 * The redirect shims in public/. They exist to turn the website's contract
 * addresses into locale pages and carry one script and nothing else — no
 * landmarks, no headings, nothing to announce. Named one by one, so a NEW page
 * that happens to have no main still fails.
 */
const REDIRECT_SHIMS = new Set([
  'index.html', 'signup/index.html', 'login/index.html',
  'reports/new/index.html', 'doctors/index.html'
]);

/* Next's own error pages, which this project does not author. */
const NOT_OURS = new Set(['404.html', '404/index.html', '_not-found/index.html']);

let failed = 0;
const fail = (m) => { console.error(`    FAIL  ${m}`); failed += 1; };

const htmlFiles = [];
(function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full);
    else if (entry.endsWith('.html')) htmlFiles.push(relative(OUT, full));
  }
})(OUT);

const strip = (s) => s.replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/gi, ' ').replace(/\s+/g, ' ').trim();
let checked = 0;

for (const page of htmlFiles.sort()) {
  if (NOT_OURS.has(page) || REDIRECT_SHIMS.has(page)) continue;
  checked += 1;
  const html = readFileSync(join(OUT, page), 'utf8');

  // One main, one h1.
  const mains = html.match(/<main[\s>]/g) ?? [];
  if (mains.length !== 1) fail(`${page}: ${mains.length} <main>, expected 1`);
  const h1s = html.match(/<h1[\s>]/g) ?? [];
  if (h1s.length !== 1) fail(`${page}: ${h1s.length} <h1>, expected 1`);

  // Headings in order, no skipped level.
  const levels = [...html.matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]));
  if (levels.length && levels[0] !== 1) fail(`${page}: starts at h${levels[0]}, not h1`);
  for (let i = 1; i < levels.length; i += 1) {
    if (levels[i] - levels[i - 1] > 1) fail(`${page}: jumps from h${levels[i - 1]} to h${levels[i]}`);
  }

  // The language the page is actually in.
  const lang = html.match(/<html[^>]*\blang="([^"]+)"/)?.[1];
  const expected = page.split('/')[0];
  if (!lang) fail(`${page}: <html> declares no lang`);
  else if (['en', 'hi', 'mr'].includes(expected) && lang !== expected) {
    fail(`${page}: <html lang="${lang}"> but the page is ${expected}`);
  }

  /*
   * Every form control is announced as something. A textarea with no label is
   * read out as "edit text, blank" and nothing else — it looks finished and is
   * not. This is the check that matters most in this app.
   */
  for (const m of html.matchAll(/<(input|textarea|select)\b([^>]*)>/g)) {
    const attrs = m[2];
    if (/\btype="(hidden|submit|button|reset)"/.test(attrs)) continue;
    const id = attrs.match(/\bid="([^"]+)"/)?.[1];
    const labelled =
      /\baria-label="[^"]+"/.test(attrs) ||
      /\baria-labelledby="[^"]+"/.test(attrs) ||
      // Whitespace before for=, not a word boundary. \b matches inside
      // data-for= too, because "-" to "f" is a boundary — so the first
      // version of this passed a textarea whose label had been renamed to
      // data-for, which is the exact fault this check exists to catch. It
      // was found by breaking it; it would not have been found by reading it.
      (id && new RegExp(`<label[^>]*\\sfor="${id}"`).test(html));
    if (!labelled) fail(`${page}: <${m[1]}> has no label (${attrs.trim().slice(0, 50)})`);
  }

  // Buttons and links need something to announce.
  for (const m of html.matchAll(/<(button|a)\b([^>]*)>([\s\S]*?)<\/\1>/g)) {
    if (/\baria-label="[^"]+"/.test(m[2]) || /\baria-labelledby=/.test(m[2])) continue;
    if (!strip(m[3]) && !/<(img|svg)\b/.test(m[3])) {
      fail(`${page}: <${m[1]}> has nothing to announce (${m[2].trim().slice(0, 40)})`);
    }
  }

  // Images carry alt, even if empty for decoration.
  for (const m of html.matchAll(/<img\b([^>]*)>/g)) {
    if (!/\balt=/.test(m[1])) fail(`${page}: <img> has no alt (${m[1].trim().slice(0, 50)})`);
  }

  // Duplicate ids break every aria reference that points at one.
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  for (const id of new Set(ids)) {
    const n = ids.filter((x) => x === id).length;
    if (n > 1) fail(`${page}: id "${id}" appears ${n} times`);
  }

  // An aria reference pointing at nothing announces nothing.
  for (const m of html.matchAll(/\baria-(labelledby|describedby|controls)="([^"]+)"/g)) {
    for (const target of m[2].split(/\s+/)) {
      if (!ids.includes(target)) fail(`${page}: aria-${m[1]}="${target}" points at no element`);
    }
  }
}

console.log();
if (checked === 0) fail('no pages were checked, so this proved nothing');
if (failed) {
  console.error(`  ${failed} failure(s) across ${checked} page(s).\n`);
  process.exit(1);
}
console.log(`  ${checked} pages: landmarks, headings, labels and references all sound.\n`);
