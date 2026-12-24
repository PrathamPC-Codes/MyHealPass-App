/*
 * Attacks the database's row-level security policies against a real
 * PostgreSQL, and fails if any attack succeeds.
 *
 * This is the one check in this repository whose failure would mean a patient
 * could read another patient's record, so it does not run against a mock. It
 * applies a local stand-in for the parts of Supabase the migrations depend on,
 * then the migrations themselves unmodified, then the attacks.
 *
 * Needs a PostgreSQL to talk to: set DATABASE_URL, or let it default to the
 * service container CI starts.
 */
import {execFileSync, spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const url = process.env.DATABASE_URL ?? 'postgresql://postgres:postgres@127.0.0.1:5432/postgres';

const run = (file) =>
  execFileSync('psql', [url, '-q', '-v', 'ON_ERROR_STOP=1', '-f', file], {
    stdio: ['ignore', 'pipe', 'pipe']
  }).toString();

const migrations = fs
  .readdirSync('supabase/migrations')
  .filter((f) => f.endsWith('.sql'))
  .sort();

// Each run starts from nothing. A test that only passes on a database it has
// never run against before is a test that cannot be repeated, and this one has
// to be runnable locally as readily as in CI.
const reset = () =>
  execFileSync(
    'psql',
    [url, '-q', '-c', 'drop schema if exists public cascade; drop schema if exists auth cascade; create schema public;'],
    {stdio: ['ignore', 'pipe', 'pipe']}
  );

let stage = 'preparing the database';
try {
  reset();
  stage = 'applying the local auth stand-in';
  run('supabase/tests/00_local_auth.sql');
  for (const m of migrations) {
    stage = `applying ${m}`;
    run(path.join('supabase/migrations', m));
    console.log(`  applied  ${m}`);
  }
  stage = 'attacking the policies';
  // The pass message arrives as a NOTICE, which psql writes to stderr, so
  // both streams are read before deciding what to report.
  const result = spawnSync(
    'psql',
    [url, '-q', '-v', 'ON_ERROR_STOP=1', '-f', 'supabase/tests/rls.sql'],
    {encoding: 'utf8'}
  );
  if (result.status !== 0) {
    throw Object.assign(new Error('rls tests failed'), {
      stdout: result.stdout,
      stderr: result.stderr
    });
  }
  const notice = /All row-level security tests passed[^\n]*/.exec(
    `${result.stderr ?? ''}${result.stdout ?? ''}`
  );
  console.log(`  ${notice ? notice[0] : 'tests ran'}`);
  console.log('\nEvery attack was refused.');
} catch (error) {
  const text = (error.stderr?.toString() ?? '') + (error.stdout?.toString() ?? '');
  const failed = /RLS TEST FAILED: [^\n]*/.exec(text);
  if (failed) {
    console.error(`\n  ${failed[0]}`);
    console.error('\nA security policy did not hold. Nothing should ship until it does.');
  } else {
    // Not a security result. Saying so matters: a setup error reported as a
    // security failure sends the next person hunting a bug that is not there.
    console.error(`\n  The check could not run, while ${stage}.`);
    console.error(`\n${text || error.message}`);
  }
  process.exit(1);
}
