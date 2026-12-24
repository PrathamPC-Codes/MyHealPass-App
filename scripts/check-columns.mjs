/*
 * Refuses a column this product has not decided to hold.
 *
 * docs/ARCHITECTURE.md says no health data is stored: no report, no summary,
 * no finding, nothing clinical. That is the single claim the whole privacy
 * story rests on, and until now nothing enforced it. A sentence in a document
 * is not a constraint; the schema is.
 *
 * This is an allowlist rather than a list of forbidden words, and deliberately
 * so. A forbidden-word list has to guess what a careless column might be
 * called, and the dangerous one is never called "diagnosis" — it is called
 * "notes", or "content", or "data". An allowlist inverts that: a column that
 * nobody has written down does not get to exist. Adding a column to a table of
 * patients should cost a moment's thought, and this is that moment.
 *
 * A second layer runs over whatever is allowed, because an allowlist only
 * records that someone made a decision, not that it was a good one.
 */
import {readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';

const DIR = 'supabase/migrations';

/* Every column this product has decided to hold, and why. */
const ALLOWED = new Map([
  ['public.profiles', new Map([
    ['id', 'which account this belongs to; the email itself lives in auth.users'],
    ['display_name', 'what a patient chooses to be called'],
    ['language', 'which of the three languages to write to them in'],
    ['created_at', 'when the account was made'],
    ['updated_at', 'when it last changed']
  ])]
]);

/*
 * Words that must not name a column whatever anyone decided. This does not
 * catch a careless column — that is the allowlist's job — it catches a
 * careless ADDITION TO the allowlist, which is a different mistake.
 */
const CLINICAL = /report|summar|finding|diagnos|symptom|prescription|medicat|allerg|haemoglob|hemoglob|observation|specimen|patholog|radiolog|dicom|icd|snomed/i;

// Table-level constraints, which are not columns.
const NOT_A_COLUMN = /^(primary|foreign|unique|check|constraint|exclude|like)\b/i;

let failed = 0;
const fail = (m) => { console.error(`    FAIL  ${m}`); failed += 1; };

/** Splits a create-table body on commas that are not inside brackets. */
function topLevelParts(body) {
  const parts = [];
  let depth = 0;
  let current = '';
  let quote = null;
  for (const ch of body) {
    if (quote) { current += ch; if (ch === quote) quote = null; continue; }
    if (ch === "'" || ch === '"') { quote = ch; current += ch; continue; }
    if (ch === '(') depth += 1;
    if (ch === ')') depth -= 1;
    if (ch === ',' && depth === 0) { parts.push(current); current = ''; continue; }
    current += ch;
  }
  if (current.trim()) parts.push(current);
  return parts;
}

/** Reads the body of a create table, matching brackets rather than guessing. */
function bodyAfter(sql, openIndex) {
  let depth = 0;
  for (let i = openIndex; i < sql.length; i += 1) {
    if (sql[i] === '(') depth += 1;
    else if (sql[i] === ')') { depth -= 1; if (depth === 0) return sql.slice(openIndex + 1, i); }
  }
  return null;
}

const found = new Map();   // table -> Set of columns declared in the migrations

for (const file of readdirSync(DIR).filter((f) => f.endsWith('.sql')).sort()) {
  // Comments can contain anything, including the word "report".
  const sql = readFileSync(join(DIR, file), 'utf8').replace(/--[^\n]*/g, '');

  for (const m of sql.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?([a-z_."]+)\s*\(/gi)) {
    const table = m[1].replace(/"/g, '');
    const body = bodyAfter(sql, m.index + m[0].length - 1);
    if (body === null) { fail(`${file}: could not read the body of ${table}`); continue; }
    if (!found.has(table)) found.set(table, new Set());
    for (const part of topLevelParts(body)) {
      const name = part.trim().split(/\s+/)[0];
      if (!name || NOT_A_COLUMN.test(name)) continue;
      found.get(table).add(name.replace(/"/g, ''));
    }
  }

  for (const m of sql.matchAll(/alter\s+table\s+(?:if\s+exists\s+)?([a-z_."]+)[\s\S]*?add\s+column\s+(?:if\s+not\s+exists\s+)?([a-z_"]+)/gi)) {
    const table = m[1].replace(/"/g, '');
    if (!found.has(table)) found.set(table, new Set());
    found.get(table).add(m[2].replace(/"/g, ''));
  }
}

if (found.size === 0) fail('no tables were found, so this check proved nothing');

for (const [table, columns] of found) {
  const allowed = ALLOWED.get(table);
  if (!allowed) {
    fail(`${table} is a table nobody has decided to hold. Add it to ALLOWED in this file, column by column, with what each is for — or do not create it.`);
    continue;
  }
  for (const column of columns) {
    if (!allowed.has(column)) {
      fail(`${table}.${column} is not on the list of columns this product holds. If it is needed, add it to ALLOWED with what it is for. If it could hold anything clinical, it does not belong in this schema at all — see docs/ARCHITECTURE.md section 3.`);
    }
  }
  for (const column of allowed.keys()) {
    if (!columns.has(column)) {
      fail(`${table}.${column} is on the list but no migration creates it. The list has drifted from the schema and no longer describes it.`);
    }
  }
  console.log(`    ${table}: ${columns.size} column(s), all accounted for`);
}

// The second layer, over whatever the list permits.
for (const [table, allowed] of ALLOWED) {
  for (const column of allowed.keys()) {
    if (CLINICAL.test(column)) {
      fail(`${table}.${column} reads as clinical, and no decision makes that acceptable here.`);
    }
  }
}

console.log();
if (failed) {
  console.error(`  ${failed} failure(s): the schema holds something nobody decided to hold.\n`);
  process.exit(1);
}
console.log('  Every column in the schema is one this product decided to hold.\n');
