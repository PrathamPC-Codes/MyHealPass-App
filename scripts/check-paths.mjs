/*
 * The contract with the website, checked against the built output.
 *
 * An earlier version of this file checked that a page SOURCE existed:
 * app/[locale]/signup/page.tsx. It passed while every link the website emits
 * returned 404, because the website links to /signup?lang=en and the app only
 * ever built /en/signup/. A check that confirms the author wrote a file is
 * not a check that a visitor can reach a page, and a green tick on a broken
 * contract is worse than no tick, because it is believed.
 *
 * So this reads out/ — what the host will actually serve — and follows the
 * links the way a browser would.
 *
 * It does not run a browser, so it cannot prove the redirect fires. What it
 * proves is the part that silently rots: that every address the website emits
 * has a file, and that every link inside those files resolves to a file that
 * exists. A wrong number of ../ segments is the likely future mistake here,
 * and it is exactly what this catches.
 */
import fs from 'node:fs';
import path from 'node:path';

const OUT = 'out';
const LOCALES = ['en', 'hi', 'mr'];
// Exactly the paths in docs/PROJECT_BRIEF.md section 6.
const CONTRACT = ['signup', 'login', 'reports/new', 'doctors'];

let failed = 0;
const fail = (m) => {
  console.error(`  FAIL  ${m}`);
  failed += 1;
};

if (!fs.existsSync(OUT)) {
  console.error(`No ${OUT}/ — run the build first.`);
  process.exit(1);
}

const served = (urlPath) => path.join(OUT, urlPath, 'index.html');

// 1. Every page the app serves in its own right.
for (const locale of LOCALES) {
  for (const route of ['', ...CONTRACT]) {
    const urlPath = route ? `${locale}/${route}` : locale;
    if (fs.existsSync(served(urlPath))) continue;
    fail(`/${urlPath}/ is missing from ${OUT}/`);
  }
}

// 2. Every address the website emits, plus the bare root a person types.
//    These have no page of their own; public/ supplies the redirect.
const entries = ['', ...CONTRACT];
for (const entry of entries) {
  const file = served(entry);
  if (!fs.existsSync(file)) {
    fail(`/${entry} has no landing file — the website links here, or a person types it`);
    continue;
  }

  // 3. Every link inside it must resolve. The body lists all three
  //    languages and the meta refresh names the no-JavaScript default, so
  //    between them they cover every address the script can send anyone to.
  const html = fs.readFileSync(file, 'utf8');
  const targets = new Set();
  for (const m of html.matchAll(/href="([^"]+)"/g)) targets.add(m[1]);
  const refresh = /content="[^"]*url=([^"]+)"/.exec(html);
  if (refresh) targets.add(refresh[1]);

  if (targets.size === 0) {
    fail(`/${entry} offers the visitor no way onward`);
    continue;
  }

  for (const target of targets) {
    // Resolved from the directory the page is served in, as a browser would.
    const resolved = path.normalize(path.join(OUT, entry, target));
    if (!resolved.startsWith(OUT)) {
      fail(`/${entry} links to ${target}, which climbs out of the site`);
      continue;
    }
    if (fs.existsSync(path.join(resolved, 'index.html'))) continue;
    fail(`/${entry} links to ${target}, which does not exist`);
  }

  const n = targets.size;
  console.log(`  ok    /${entry || ''} → ${n} link${n === 1 ? '' : 's'}, all resolve`);
}

console.log(
  failed === 0
    ? `\n${entries.length} contract addresses and ${LOCALES.length * (CONTRACT.length + 1)} pages all reachable.`
    : `\n${failed} contract problem(s).`
);
process.exit(failed === 0 ? 0 : 1);
