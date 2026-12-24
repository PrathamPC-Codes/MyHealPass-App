/*
 * Reads the built output and fails if anything shaped like a secret is in it.
 *
 * This app is a static export. Every file under out/ is downloaded by anyone
 * who opens it, so "in the build" and "public" mean the same thing. The danger
 * is not malice, it is a plausible afternoon: a key that does not work in the
 * browser, a NEXT_PUBLIC_ prefix added to make it work, and a key that bypasses
 * every row-level security policy now shipped to every visitor.
 *
 * The policies in supabase/migrations/ are the thing protecting one patient
 * from another, and a leaked secret key is the one input that makes all of
 * them irrelevant at once. So this check exists to make that mistake loud.
 *
 * It errs toward false alarms. A false alarm costs a minute; the thing it is
 * looking for cannot be taken back once published.
 */
import fs from 'node:fs';
import path from 'node:path';

const OUT = 'out';

const PATTERNS = [
  [/sb_secret_[A-Za-z0-9_-]{8,}/g, 'a backend secret key, which bypasses every security policy'],
  [/\bsk-[A-Za-z0-9_-]{16,}/g, 'a model provider API key'],
  [/\bAKIA[0-9A-Z]{16}\b/g, 'an AWS access key id'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/g, 'a private key'],
  [/\bghp_[A-Za-z0-9]{20,}/g, 'a GitHub personal access token'],
  [/\bxox[baprs]-[A-Za-z0-9-]{10,}/g, 'a Slack token']
];

// A legacy Supabase key is a JWT whose payload names the role. The dangerous
// one is indistinguishable from the safe one by eye, so the payload is read
// rather than guessed at.
const JWT = /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g;

const walk = (dir) =>
  fs.readdirSync(dir, {withFileTypes: true}).flatMap((e) => {
    const full = path.join(dir, e.name);
    return e.isDirectory() ? walk(full) : [full];
  });

if (!fs.existsSync(OUT)) {
  console.error(`No ${OUT}/ — run the build first.`);
  process.exit(1);
}

const findings = [];
const files = walk(OUT).filter((f) => !/\.(woff2?|png|jpg|jpeg|gif|webp|avif|ico|mp4)$/i.test(f));

for (const file of files) {
  const text = fs.readFileSync(file, 'utf8');

  for (const [pattern, what] of PATTERNS) {
    for (const hit of text.matchAll(pattern)) {
      findings.push({file, what, shown: `${hit[0].slice(0, 12)}…`});
    }
  }

  for (const hit of text.matchAll(JWT)) {
    let payload;
    try {
      payload = JSON.parse(Buffer.from(hit[0].split('.')[1], 'base64url').toString('utf8'));
    } catch {
      continue; // not a readable JWT; nothing to judge it on
    }
    const role = String(payload.role ?? '');
    if (role && role !== 'anon') {
      findings.push({
        file,
        what: `a token whose role is "${role}" — only "anon" may be published`,
        shown: `${hit[0].slice(0, 12)}…`
      });
    }
  }
}

if (findings.length === 0) {
  console.log(`  Checked ${files.length} built files. Nothing shaped like a secret.`);
  process.exit(0);
}

console.error(`\n  ${findings.length} possible secret(s) in the build:\n`);
for (const f of findings) {
  console.error(`    ${f.file}`);
  console.error(`      ${f.shown}  — ${f.what}\n`);
}
console.error('  Nothing may be published until these are out of the build.');
console.error('  A secret that has been served once must be treated as leaked and replaced.\n');
process.exit(1);
