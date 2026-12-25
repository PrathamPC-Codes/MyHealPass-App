/*
 * Proves that pasting a report sends nothing and stores nothing.
 *
 * The page promises a patient that their report stays in their browser. A
 * comment saying so is worth nothing: a fetch added later, or a stray
 * localStorage write, would break the promise silently and no existing check
 * would notice. So this drives a real browser, pastes a report, and watches.
 *
 * It asserts three things after the text is typed:
 *   no network request of any kind was made
 *   localStorage is empty
 *   sessionStorage is empty
 *
 * Run against the built output, because what ships is what matters.
 *
 * NOT part of `npm run check:built` yet. It needs a browser, and adding one to
 * the build pipeline is a dependency decision that has not been taken. Run it
 * by hand with `npm run check:no-network` before any change to how the report
 * text is handled. When a browser is available in the pipeline, move it into
 * check:built: a promise this specific deserves a gate, not a habit.
 */
import {spawn} from 'node:child_process';
import {cpSync, mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createRequire} from 'node:module';

// Playwright lives in different places depending on where this runs, and a
// check that silently skips is worse than no check at all: it would report a
// privacy promise as kept without testing it. So this fails loudly instead.
const require_ = createRequire(import.meta.url);
let playwright;
for (const where of ['playwright', '/opt/node-tools/node_modules/playwright/index.js']) {
  try { playwright = require_(where); break; } catch { /* try the next one */ }
}
if (!playwright) {
  console.error('\n  Playwright is not installed, so this check cannot run.');
  console.error('  It proves a patient\'s report is never sent or stored, so it is not');
  console.error('  optional. Install it, or run: npx playwright install --with-deps chromium\n');
  process.exit(1);
}

const PORT = 4821;
const BASE = `http://127.0.0.1:${PORT}/MyHealPass-App`;

const REPORT = `EXAMPLE DIAGNOSTICS
Patient Name : SPECIMEN, EXAMPLE
Haemoglobin            9.2   g/dL     13.0 - 17.0
Platelet Count         148   10^3/uL  150 - 410
Serum Creatinine      1.42   mg/dL    0.70 - 1.30
HbA1c                  7.8   %        4.0 - 5.6`;

// Served from a temporary directory, under the same sub-folder the host
// serves it from, so the page runs at the address it will really run at. It is
// outside the project on purpose: a copy of the build inside the repository
// gets linted, and minified output produces thousands of meaningless warnings.
const root = mkdtempSync(join(tmpdir(), 'myhealpass-serve-'));
cpSync('out', join(root, 'MyHealPass-App'), {recursive: true});
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'],
  {cwd: root, stdio: 'ignore'});
await new Promise((r) => setTimeout(r, 900));

let failures = 0;
const fail = (m) => { console.error(`    FAIL  ${m}`); failures += 1; };

/*
 * A failure of this check and a failure to RUN this check are different
 * things, and saying so is the whole point of this variable.
 *
 * The page proves it read the report by printing a count. If the page never
 * hydrates, no count appears, and the honest reading of that is "the check
 * could not run" — but the first version of this file reported it as "the
 * report did not stay in the browser", which is a privacy failure, which is
 * frightening, and which was not true. It cost real time: the build had simply
 * been made without BASE_PATH, so every script 404'd under the path this
 * server uses, and nothing ran at all.
 *
 * check-policies.mjs already learned this lesson. This file had not.
 */
const notLoaded = [];

try {
  const browser = await playwright.chromium.launch();
  for (const locale of ['en', 'hi', 'mr']) {
    const page = await browser.newPage();
    page.on('response', (r) => {
      if (r.status() === 404 && /\.(js|css)$/.test(r.url().split('?')[0])) {
        notLoaded.push(`${locale}: ${new URL(r.url()).pathname}`);
      }
    });
    await page.goto(`${BASE}/${locale}/reports/new/`, {waitUntil: 'networkidle'});

    // Everything from here on is the part under test.
    const sent = [];
    page.on('request', (r) => sent.push(`${r.method()} ${r.url()}`));

    const box = page.locator('#report-text');
    await box.fill(REPORT);
    await page.waitForTimeout(1200);          // time for anything deferred to fire

    const shown = (await page.locator('[aria-live="polite"]').first().innerText()).replace(/\s+/g, ' ');
    const stored = await page.evaluate(() => ({
      local: Object.keys(localStorage), session: Object.keys(sessionStorage),
      cookies: document.cookie
    }));

    if (sent.length) fail(`${locale}: ${sent.length} request(s) sent — ${sent.slice(0, 3).join(', ')}`);
    if (stored.local.length) fail(`${locale}: localStorage holds ${stored.local.join(', ')}`);
    if (stored.session.length) fail(`${locale}: sessionStorage holds ${stored.session.join(', ')}`);
    if (stored.cookies) fail(`${locale}: a cookie was set — ${stored.cookies}`);
    // The page must actually have read the report, or this proves nothing.
    // Marathi renders the count in Devanagari digits, which is what CLDR says
    // Marathi does. Both scripts count as a number here.
    // Only counted as a failure when the page actually loaded; otherwise it is
    // reported below as a build that could not run, which is what it is.
    if (!/[\d\u0966-\u096F]/.test(shown) && notLoaded.length === 0) {
      fail(`${locale}: the page reported no count, so nothing was read`);
    }

    console.log(`    ${locale}: requests=${sent.length} localStorage=${stored.local.length} ` +
                `sessionStorage=${stored.session.length} | "${shown.slice(0, 54)}…"`);
    await page.close();
  }
  await browser.close();
} finally {
  server.kill();
  rmSync(root, {recursive: true, force: true});
}

console.log();
if (notLoaded.length > 0) {
  console.error('  The check could not run, because the build did not load.\n');
  console.error(`  ${notLoaded.length} script or stylesheet request(s) returned 404, starting with:`);
  for (const u of notLoaded.slice(0, 3)) console.error(`    ${u}`);
  console.error('\n  This is almost always a build made without BASE_PATH. This server'); 
  console.error('  serves the app under /MyHealPass-App/, so a build without that prefix');
  console.error('  asks for its scripts at the wrong address and nothing runs.');
  console.error('  Build with: BASE_PATH=/MyHealPass-App npm run build\n');
  console.error('  This is NOT a privacy failure. Nothing has been proved either way.\n');
  process.exit(2);
}
if (failures) {
  console.error(`  ${failures} failure(s): the report did not stay in the browser.\n`);
  process.exit(1);
}
console.log('  The report stays in the browser: nothing sent, nothing stored, in all 3 languages.\n');
