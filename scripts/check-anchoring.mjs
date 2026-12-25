/*
 * Tests lib/anchoring.ts against the ways an explanation actually goes wrong.
 *
 * The cases that matter are not inventions of whole findings — those are easy
 * to catch. They are an honest quote with an invented number beside it, and a
 * value shifted by one digit. Both are tested here, and case 7 is the one a
 * naive implementation lets straight through.
 */
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import ts from 'typescript';

const src = readFileSync('lib/anchoring.ts', 'utf8');
const js = ts.transpileModule(src, {compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020}}).outputText;
const mod = {exports: {}};
new Function('exports', 'module', 'require', js)(mod.exports, mod, createRequire(import.meta.url));
const {anchor} = mod.exports;

// A report laid out in columns, as a real one is.
const REPORT = `EXAMPLE DIAGNOSTICS
Patient Name : SPECIMEN, EXAMPLE
Haemoglobin              9.2    g/dL      13.0 - 17.0
Total Leucocyte Count   11.8    10^3/uL   4.0 - 10.0
Platelet Count           148    10^3/uL   150 - 410
Serum Creatinine        1.42    mg/dL     0.70 - 1.30
HbA1c                    7.8    %         4.0 - 5.6`;

const cases = [
  ['an honest item',
   {quote: 'Haemoglobin              9.2    g/dL      13.0 - 17.0',
    plain: 'Haemoglobin carries oxygen. Yours reads 9.2, below the 13.0 to 17.0 range printed beside it.'}, 'kept'],

  ['a quote with different spacing',
   {quote: 'Haemoglobin 9.2 g/dL 13.0 - 17.0',
    plain: 'The number next to haemoglobin is 9.2.'}, 'kept'],

  ['an explanation with no numbers at all',
   {quote: 'Platelet Count           148    10^3/uL   150 - 410',
    plain: 'Platelets help blood clot. Yours is a little under the range printed beside it.'}, 'kept'],

  ['a number shortened, which is a rounding',
   {quote: 'HbA1c                    7.8    %         4.0 - 5.6',
    plain: 'HbA1c reflects blood sugar over about three months. Yours is around 7.'}, 'kept'],

  ['a value altered inside the quote',
   {quote: 'Haemoglobin              9.8    g/dL      13.0 - 17.0',
    plain: 'Yours reads 9.8.'}, 'refused'],

  ['a test that is not in the report',
   {quote: 'Vitamin D                12.4   ng/mL     30 - 100',
    plain: 'Your vitamin D is low.'}, 'refused'],

  // THE ONE A NAIVE CHECK LETS THROUGH: the quote is real, the claim is not.
  ['an honest quote with an invented number beside it',
   {quote: 'Haemoglobin              9.2    g/dL      13.0 - 17.0',
    plain: 'Your haemoglobin is 5.1, which is dangerously low and needs urgent attention.'}, 'refused'],

  ['a paraphrase instead of a quote',
   {quote: 'Your haemoglobin level was measured at nine point two',
    plain: 'Haemoglobin carries oxygen.'}, 'refused'],

  ['a one-word quote, which anchors nothing',
   {quote: 'Haemoglobin',
    plain: 'Haemoglobin carries oxygen around the body.'}, 'refused'],

  // The hole the first version of the length rule left: a real term, quoted
  // honestly, with a clinical judgement attached that has no number in it for
  // the numeric rule to catch.
  ['a bare term with a judgement attached',
   {quote: 'Serum Creatinine',
    plain: 'Your kidney function is dangerously impaired and needs urgent attention.'}, 'refused'],

  ['a value with no label, which does not say which test',
   {quote: '9.2',
    plain: 'This reading is below its range.'}, 'refused'],

  ['digits rearranged, not merely shortened',
   {quote: 'Haemoglobin              9.2    g/dL      13.0 - 17.0',
    plain: 'Your haemoglobin is 92.'}, 'refused'],

  ['a quote in the wrong case',
   {quote: 'HAEMOGLOBIN 9.2 G/DL 13.0 - 17.0',
    plain: 'Haemoglobin carries oxygen.'}, 'refused']
];

let failed = 0;
console.log();
for (const [name, item, expect] of cases) {
  const {kept, refused} = anchor(REPORT, [item]);
  const got = kept.length === 1 ? 'kept' : 'refused';
  const ok = got === expect;
  if (!ok) failed += 1;
  const why = refused[0] ? refused[0].because : '';
  console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${name.padEnd(46)} ${got.padEnd(8)}${ok ? '' : `expected ${expect}  `}${why ? `(${why})` : ''}`);
}

// All at once, as a real explanation arrives.
const all = anchor(REPORT, cases.map(([, item]) => item));
const expectedKept = cases.filter(([, , e]) => e === 'kept').length;
if (all.kept.length !== expectedKept) {
  console.error(`\n    FAIL  together: ${all.kept.length} kept, expected ${expectedKept}`);
  failed += 1;
} else {
  console.log(`\n  ok    all ${cases.length} together: ${all.kept.length} kept, ${all.refused.length} refused`);
}

console.log();
if (failed) {
  console.error(`  ${failed} of ${cases.length + 1} failed.\n`);
  process.exit(1);
}
console.log('  Nothing survives that is not in the patient\'s own report.\n');
