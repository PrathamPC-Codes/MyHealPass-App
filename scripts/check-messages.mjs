// Fails if any locale's message catalogue has drifted from English — a missing
// key in a static export becomes a visible error on a live page, not a warning.
import fs from 'node:fs';
import path from 'node:path';

const dir = path.join(process.cwd(), 'messages');
const reference = 'en';

const flatten = (value, prefix = '') =>
  Object.entries(value).flatMap(([key, child]) => {
    const name = prefix ? `${prefix}.${key}` : key;
    return child !== null && typeof child === 'object'
      ? flatten(child, name)
      : [name];
  });

const read = (locale) =>
  JSON.parse(fs.readFileSync(path.join(dir, `${locale}.json`), 'utf8'));

const locales = fs
  .readdirSync(dir)
  .filter((file) => file.endsWith('.json'))
  .map((file) => path.basename(file, '.json'));

const expected = flatten(read(reference)).sort();
let failed = false;

for (const locale of locales.filter((l) => l !== reference)) {
  const actual = flatten(read(locale)).sort();
  const missing = expected.filter((key) => !actual.includes(key));
  const extra = actual.filter((key) => !expected.includes(key));

  if (missing.length || extra.length) {
    failed = true;
    console.error(`${locale}.json does not match ${reference}.json`);
    missing.forEach((key) => console.error(`  missing: ${key}`));
    extra.forEach((key) => console.error(`  unknown: ${key}`));
  } else {
    console.log(`${locale}.json — ${actual.length} keys, matches ${reference}.json`);
  }
}

/**
 * Translation progress. Mismatched keys fail the build; text still identical
 * to English does not — Hindi and Marathi deliberately carry the English copy
 * until milestone W10, with a notice on those pages saying so. Reporting the
 * count keeps the remaining work visible instead of letting it look finished.
 */
const values = (locale) => {
  const out = {};
  const walk = (node, prefix) => {
    for (const [key, value] of Object.entries(node)) {
      const path = prefix ? `${prefix}.${key}` : key;
      if (value && typeof value === 'object') walk(value, path);
      else out[path] = value;
    }
  };
  walk(read(locale), '');
  return out;
};

/**
 * Keys that are the same in every language on purpose, and why.
 *
 * Everything not on this list has to differ from English in Hindi and Marathi,
 * and the check fails if it does not. Before W10 this was only counted and
 * printed; now that the catalogues are translated, an untranslated string is a
 * bug — most likely a new English key added later and never carried across.
 */
const SHARED = new Map([
  ['Meta.appName', 'the brand name, written the same way in every language']
]);

const base = values(reference);
const total = Object.keys(base).length;

for (const locale of locales.filter((l) => l !== reference)) {
  const theirs = values(locale);
  const same = Object.keys(base).filter((key) => theirs[key] === base[key]);
  const untranslated = same.filter((key) => !SHARED.has(key));
  const done = total - same.length;

  console.log(
    `${locale}.json — ${done} of ${total} strings in ${locale}, ` +
      `${SHARED.size} shared with English on purpose` +
      (untranslated.length > 0 ? `, ${untranslated.length} still in English` : '')
  );

  for (const key of untranslated) {
    console.error(`  ${locale}: ${key} is still the English string`);
    failed = true;
  }
}

/*
 * No plural may print its number with ICU's "#".
 *
 * "#" is formatted in the locale's own numbering system, and CLDR gives Marathi
 * the Devanagari one — so a count rendered that way reads "४" while the lab
 * report the patient is asked to compare it against reads "4". The messages
 * pass the number twice instead: `count` for the plural rule, `shown` as a
 * string for printing. Writing "#" is tidier and silently wrong, so it is
 * refused here rather than noticed on a Marathi page nobody is reading.
 */
for (const locale of locales) {
  const theirs = values(locale);
  for (const [key, text] of Object.entries(theirs)) {
    if (typeof text !== 'string') continue;
    if (!/\{[^}]*,\s*plural\s*,/.test(text)) continue;
    // "#" inside the plural's own branches, not a stray hash in prose.
    if (/\{[^{}]*\}|#/.test(text) && /\{[^}]*plural[^}]*\{[^{}]*#/.test(text.replace(/\s+/g, ' '))) {
      console.error(
        `  ${locale}: ${key} prints its number with "#". Use {shown} instead; ` +
        `see the note in this file.`
      );
      failed = true;
    }
  }
}

if (failed) process.exit(1);
console.log(`All ${locales.length} catalogues agree.`);
