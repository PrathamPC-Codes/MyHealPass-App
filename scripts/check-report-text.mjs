/*
 * Tests lib/reportText.ts against the cases that matter, including the two
 * that defeated earlier versions of the logic. A check that only proves the
 * good case works is the check that let those versions through.
 */
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import ts from 'typescript';

const src = readFileSync('lib/reportText.ts', 'utf8');
const js = ts.transpileModule(src, {compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020}}).outputText;
const mod = {exports: {}};
new Function('exports', 'module', 'require', js)(mod.exports, mod, createRequire(import.meta.url));
const {readReportText} = mod.exports;

const LETTERHEAD = `EXAMPLE DIAGNOSTICS PVT LTD
Example Road, Shivajinagar, Pune 411005 | Tel 020-2553 1234 | NABL M-0123
CIN U85100MH2019PTC123456 | GST 27AAACE1234F1Z5
Patient Name : SPECIMEN, EXAMPLE      Lab No : 2612240098765
Age / Sex : 54 Y / M                  UHID : EX-00123456
Ref. Doctor : DR EXAMPLE, MBBS MD (Reg 2011/04/5678)
Sample Collected : 02-Dec-2026 08:15  Barcode : 9876543210
Report Released  : 02-Dec-2026 17:40  Report No : R-2026-114523`;

const RESULTS = `Haemoglobin            9.2   g/dL     13.0 - 17.0
Total Leucocyte Count 11.8   10^3/uL  4.0 - 10.0
Platelet Count         148   10^3/uL  150 - 410
Serum Creatinine      1.42   mg/dL    0.70 - 1.30
HbA1c                  7.8   %        4.0 - 5.6`;

const cases = [
  ['nothing pasted',                     '',                          'empty'],
  ['a few stray words',                  'my report',                 'empty'],
  // THE ONE THAT DEFEATED VERSION 1 AND VERSION 2.
  ['letterhead only, no results',        LETTERHEAD,                  'noResults'],
  ['an ordinary email, not a report',    'Dear sir, please find attached my report from the hospital. Regards.', 'noResults'],
  ['one result only',                    'Haemoglobin 9.2 g/dL 13.0 - 17.0', 'fewResults'],
  ['a whole report',                     LETTERHEAD + '\n' + RESULTS, 'readable'],
  ['results with no ranges printed',     'Haemoglobin 9.2 g/dL\nPlatelet Count 148 10^3/uL\nCreatinine 1.42 mg/dL\nHbA1c 7.8 %\nVitamin D 18.4 ng/mL', 'readable'],
  ['results with no units printed',      'Haemoglobin 9.2 13.0 - 17.0\nPlatelets 148 150 - 410\nCreatinine 1.42 0.70 - 1.30\nHbA1c 7.8 4.0 - 5.6', 'readable'],
  // The unit printed AFTER the range, which many reports do. Here the range
  // and the value+unit overlap on the same number. Counting both would turn
  // two results into four and call a part-pasted report complete, so this
  // case exists to hold the overlap guard in readReportText in place.
  ['two results, unit after range',      'Haemoglobin 9.2 13.0 - 17.0 g/dL\nCreatinine 1.42 0.70 - 1.30 mg/dL', 'fewResults']
];

let failed = 0;
console.log();
for (const [name, text, expect] of cases) {
  const got = readReportText(text);
  const ok = got.kind === expect;
  if (!ok) failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${name.padEnd(34)} found=${String(got.found).padEnd(3)} -> ${got.kind}${ok ? '' : `   expected ${expect}`}`);
}

console.log();
if (failed) {
  console.error(`  ${failed} of ${cases.length} failed.\n`);
  process.exit(1);
}
console.log(`  All ${cases.length} passed: a letterhead alone is never read as a report.\n`);
