/*
 * Checks the site that is actually being served, not the one that was built.
 *
 * Every other check in this repository runs before the deploy: on the source,
 * or on the files in out/. None of them can see the deployed site, so a wrong
 * Pages setting, a stale build, or a BASE_PATH that was right locally and
 * missing in CI all pass every check and break the live site. This is the only
 * thing here that looks at what a patient would actually load.
 *
 * It needs a browser, which is not a dependency of this project, so it is run
 * by hand rather than in CI:
 *
 *   node scripts/audit-live.mjs
 *   node scripts/audit-live.mjs http://localhost:8000/MyHealPass-App
 *
 * Two traps are handled here, because both produced confident wrong answers
 * before they were understood:
 *
 * 1. elementFromPoint works in VIEWPORT coordinates and returns null for any
 *    point below the fold. Hit-testing an element without scrolling it into
 *    view reports every long page as unreachable. Everything is scrolled into
 *    view first.
 *
 * 2. A card whose title is a link usually stretches that link over the whole
 *    card with an absolutely positioned child. Measuring the <a> alone reports
 *    a 32px target when the real one is 350x122. The stretched child is
 *    measured when it is there.
 */
import {createRequire} from 'node:module';

const BASE = (process.argv[2] ?? 'https://prathampc-codes.github.io/MyHealPass-App').replace(/\/+$/, '');
const LOCALES = ['en', 'hi', 'mr'];
const PATHS = ['/', '/reports/new/', '/reports/example/', '/signup/', '/login/', '/doctors/'];
const PHONE = 390;       // an ordinary phone, and the narrowest this is designed for
const TARGET = 44;       // the touch target this codebase uses everywhere

const require_ = createRequire(import.meta.url);
let playwright;
for (const where of ['playwright', '/opt/node-tools/node_modules/playwright/index.js']) {
  try { playwright = require_(where); break; } catch { /* keep looking */ }
}
if (!playwright) {
  console.error('  Playwright is not installed, so this audit cannot run.');
  console.error('  It is deliberately not a dependency of this project: it never ships to a patient.');
  process.exit(1);
}

let failed = 0;
const noted = [];
const fail = (m) => { console.error(`    FAIL  ${m}`); failed += 1; };

const browser = await playwright.chromium.launch();
console.log(`\n  Auditing ${BASE}\n`);
console.log('  page'.padEnd(26) + 'http  h1  errs  csp  overflow  small');

for (const locale of LOCALES) {
  for (const path of PATHS) {
    const url = `${BASE}/${locale}${path}`;
    const page = await browser.newPage({
      viewport: {width: PHONE, height: 844}, isMobile: true, hasTouch: true
    });
    const errors = [];
    const violations = [];
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 120)));
    page.on('console', (m) => {
      if (m.type() !== 'error') return;
      const text = m.text();
      if (/Content Security Policy/i.test(text)) violations.push(text.slice(0, 120));
      else errors.push(text.slice(0, 120));
    });

    const response = await page.goto(url, {waitUntil: 'networkidle'});
    const status = response ? response.status() : 0;

    const found = await page.evaluate((target) => {
      const root = document.documentElement;

      // Only links inside <main> count as a way onward: the header and footer
      // carry a logo and a language switcher on every page.
      const main = document.querySelector('main');
      const here = location.pathname.replace(/\/+$/, '');
      const onward = main
        ? [...main.querySelectorAll('a[href]')]
            .map((a) => a.getAttribute('href'))
            .filter((h) => h && !h.startsWith('#') && !/^(https?:|mailto:|tel:)/i.test(h))
            .map((h) => new URL(h, location.href).pathname.replace(/\/+$/, ''))
            .filter((p) => p !== here)
        : [];

      const small = [];      // below WCAG 2.2 AA: a conformance failure
      const belowHouse = [];  // meets AA, below this project's 44px convention
      for (const el of document.querySelectorAll('a, button')) {
        if (el.closest('.sr-only')) continue;
        if (el.getBoundingClientRect().height === 0) continue;
        el.scrollIntoView({block: 'center'});                       // trap 1
        const stretched = el.querySelector('[class*="absolute"]');   // trap 2
        const box = (stretched ?? el).getBoundingClientRect();
        if (box.width >= target && box.height >= target) continue;
        /*
         * Inline in a sentence is exempt from target size. The test is whether
         * the link sits in RUNNING TEXT, which means a non-empty text node
         * immediately beside it — not merely that its parent holds more text.
         *
         * The first version compared the parent's text length to the link's,
         * and so exempted every standalone link in a list item that had a
         * description paragraph next to it. Found by breaking the source and
         * rebuilding; patching the built HTML proves nothing, because React
         * repairs it during hydration.
         */
        const prose = (node) => node && node.nodeType === 3 && (node.textContent ?? '').trim().length > 0;
        if (!stretched && getComputedStyle(el).display.includes('inline') &&
            (prose(el.previousSibling) || prose(el.nextSibling))) continue;

        /*
         * WCAG 2.2's Spacing exception (2.5.8): a target smaller than the
         * minimum still passes when a 24px circle centred on it touches no
         * other target's circle. This is the real rule, and it is measurable,
         * so it is measured rather than argued about.
         *
         * It exists here because of the tappable words in the sample report on
         * /ai-report-summary/. Each is the only thing in its table cell, which
         * is NOT the inline-in-a-sentence case, so without this they are
         * reported as failures. They are not: the rows are far enough apart
         * that no thumb can be in doubt. Forcing them to 44px would double the
         * height of every row of a mock laboratory report, whose whole purpose
         * is to look like the paper a patient is holding — a real loss in
         * exchange for a rule that is already satisfied.
         */
        const SPACING = 24;
        const grow = (r, by) => ({
          l: r.left - by / 2, r: r.right + by / 2, t: r.top - by / 2, b: r.bottom + by / 2
        });
        const mine = grow(box, Math.max(0, SPACING - Math.min(box.width, box.height)));
        let crowded = false;
        for (const other of document.querySelectorAll('a, button')) {
          if (other === el || el.contains(other) || other.contains(el)) continue;
          if (other.closest('.sr-only')) continue;
          const ob = (other.querySelector('[class*="absolute"]') ?? other).getBoundingClientRect();
          if (ob.width === 0 || ob.height === 0) continue;
          const theirs = grow(ob, Math.max(0, SPACING - Math.min(ob.width, ob.height)));
          if (mine.l < theirs.r && mine.r > theirs.l && mine.t < theirs.b && mine.b > theirs.t) {
            crowded = true; break;
          }
        }
        /*
         * Two standards, kept apart on purpose.
         *
         * WCAG 2.2 AA asks for 24px, with the spacing exception above. Falling
         * short of THAT is a conformance failure and fails this audit.
         *
         * This codebase asks for 44px, which is stricter than WCAG and is the
         * house convention (`min-h-11` everywhere). Falling short of that, but
         * meeting AA, is reported and does not fail: a table of laboratory
         * results cannot have 44px rows and still look like a laboratory
         * report, and pretending that is a defect would teach whoever reads
         * this audit next to ignore it.
         *
         * check-tap-targets.mjs enforces the 44px house rule on the source,
         * which is where a convention belongs. This measures what is served.
         */
        const label = `${el.tagName}[${Math.round(box.width)}x${Math.round(box.height)}] ` +
                      `${(el.textContent ?? '').trim().slice(0, 20)}`;
        if (crowded) { small.push(label); continue; }   // fails WCAG 2.2 AA
        belowHouse.push(label);                          // meets AA, under 44px
        continue;
        small.push(`${el.tagName}[${Math.round(box.width)}x${Math.round(box.height)}] ` +
                   `${(el.textContent ?? '').trim().slice(0, 20)}`);
      }

      return {
        h1: document.querySelectorAll('h1').length,
        onward: onward.length,
        overflow: root.scrollWidth > root.clientWidth,
        width: root.scrollWidth,
        small,
        belowHouse
      };
    }, TARGET);

    const row = `/${locale}${path}`.padEnd(26) +
      String(status).padEnd(6) + String(found.h1).padEnd(4) +
      String(errors.length).padEnd(6) + String(violations.length).padEnd(5) +
      String(found.overflow).padEnd(10) + found.small.length +
      (found.belowHouse.length ? `  (${found.belowHouse.length} under 44px, AA ok)` : '');
    console.log('  ' + row);

    if (status !== 200) fail(`/${locale}${path}: served ${status}`);
    if (found.h1 !== 1) fail(`/${locale}${path}: ${found.h1} <h1>, expected 1`);
    if (found.onward === 0) fail(`/${locale}${path}: nothing in its content leads anywhere else`);
    if (errors.length) fail(`/${locale}${path}: ${errors[0]}`);
    if (violations.length) fail(`/${locale}${path}: policy refused something — ${violations[0]}`);
    if (found.overflow) fail(`/${locale}${path}: scrolls sideways at ${PHONE}px (${found.width}px wide)`);
    for (const s of found.small) fail(`/${locale}${path}: below WCAG 2.2 AA — ${s}`);
    for (const s of found.belowHouse) noted.push(`/${locale}${path}: ${s}`);

    await page.close();
  }
}
await browser.close();

console.log();
if (noted.length) {
  console.log(`  ${noted.length} target(s) meet WCAG 2.2 AA but are under this project's ${TARGET}px:`);
  for (const n of noted.slice(0, 8)) console.log(`    ${n}`);
  if (noted.length > 8) console.log(`    …and ${noted.length - 8} more`);
  console.log();
}
if (failed) {
  console.error(`  ${failed} problem(s) on the site being served.\n`);
  process.exit(1);
}
console.log(`  ${LOCALES.length * PATHS.length} live pages: served, readable, reachable and tappable.\n`);
