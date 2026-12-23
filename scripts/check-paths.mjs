/*
 * The four paths the website links to must exist.
 *
 * docs/PROJECT_BRIEF.md section 6 is a contract between two repositories that
 * deploy separately. Nothing in either build can notice when one side breaks
 * it: the website would go on emitting links, and this app would go on
 * answering 404, and the first person to find out would be a patient who
 * clicked "Sign up".
 *
 * So the contract is checked here, in CI, against the files on disk. Renaming
 * a route in this repository now fails the build instead of quietly breaking
 * a button somewhere else.
 */
import fs from 'node:fs';
import path from 'node:path';

const PATHS = ['signup', 'login', 'reports/new', 'doctors'];
const LOCALES = ['en', 'hi', 'mr'];

let failed = 0;
const fail = (message) => {
  console.error(`  FAIL  ${message}`);
  failed += 1;
};

for (const route of PATHS) {
  const file = path.join('app', '[locale]', route, 'page.tsx');
  if (fs.existsSync(file)) {
    console.log(`  ok    /{locale}/${route}`);
  } else {
    fail(`/{locale}/${route} has no page — the website links here (brief section 6)`);
  }
}

// The website passes ?lang=, and every locale it can send must be one this app
// serves. A mismatch would land a Hindi reader on a 404 rather than in Hindi.
const routing = fs.readFileSync(path.join('i18n', 'routing.ts'), 'utf8');
for (const locale of LOCALES) {
  if (routing.includes(`'${locale}'`)) {
    console.log(`  ok    locale ${locale}`);
  } else {
    fail(`locale ${locale} is in the contract but not in i18n/routing.ts`);
  }
}

console.log(
  failed === 0
    ? `\nAll ${PATHS.length} contract paths and ${LOCALES.length} locales are present.`
    : `\n${failed} contract problem(s).`
);
process.exit(failed === 0 ? 0 : 1);
