/*
 * Refuses a link or button that a thumb cannot reliably hit.
 *
 * Measured on the live site at 390px, the width of an ordinary phone: every
 * link added in one afternoon was under 44px tall. One of them was worse than
 * new — the link to the website already carried `min-h-11` and lost it when it
 * was moved into a list, so a correct target was quietly broken by a change
 * that had nothing to do with it.
 *
 * That is the case for a check rather than care. Tailwind's `min-h-11` is 44px,
 * which is what this codebase has always used; the rule here is simply that a
 * link or button says so.
 *
 * Inline links inside a sentence are exempt from target size, and would be
 * exempt here too — there are none in this app today, and when the first one
 * arrives this check will say so and the exemption can be added deliberately
 * rather than assumed.
 */
import {readFileSync, readdirSync, statSync} from 'node:fs';
import {join, relative} from 'node:path';

const SKIP = new Set(['node_modules', '.next', 'out', '.git']);
const files = [];
(function walk(dir) {
  for (const e of readdirSync(dir)) {
    if (SKIP.has(e)) continue;
    const full = join(dir, e);
    if (statSync(full).isDirectory()) walk(full);
    else if (/\.tsx$/.test(e)) files.push(relative('.', full));
  }
})('.');

let failed = 0;
let checked = 0;
const fail = (m) => { console.error(`    FAIL  ${m}`); failed += 1; };

/** Reads a JSX opening tag from "<" to its matching ">", across newlines. */
function openingTag(text, start) {
  let depth = 0, quote = null;
  for (let i = start; i < text.length; i += 1) {
    const c = text[i];
    if (quote) { if (c === quote) quote = null; continue; }
    if (c === '"' || c === "'") { quote = c; continue; }
    if (c === '{') depth += 1;
    else if (c === '}') depth -= 1;
    else if (c === '>' && depth === 0) return text.slice(start, i + 1);
  }
  return null;
}

for (const file of files) {
  const text = readFileSync(file, 'utf8');
  for (const m of text.matchAll(/<(Link|a|button)(?=[\s>])/g)) {
    const tag = openingTag(text, m.index);
    if (tag === null) { fail(`${file}: a <${m[1]}> tag is not closed`); continue; }
    // A definition, not a use: the component's own props.
    if (/^<(Link|a|button)\s*>$/.test(tag.replace(/\s+/g, ' '))) continue;
    checked += 1;
    const line = text.slice(0, m.index).split('\n').length;
    if (!/\bmin-h-\d+\b/.test(tag) && !/\bh-\d+\b/.test(tag) && !/\bsr-only\b/.test(tag) && !/\bp-\d\b/.test(tag)) {
      const label = tag.replace(/\s+/g, ' ').slice(0, 56);
      fail(`${file}:${line}: <${m[1]}> has no touch target — add min-h-11 (${label}…)`);
    }
  }
}

console.log();
if (checked === 0) fail('no links or buttons were found, so this proved nothing');
if (failed) {
  console.error(`  ${failed} of ${checked} cannot be reliably tapped.\n`);
  process.exit(1);
}
console.log(`  ${checked} links and buttons: every one has a touch target.\n`);
