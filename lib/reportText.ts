/*
 * Reads pasted report text and says how much of it is actually a report.
 *
 * Why this exists: the failure that matters is not an empty box, it is text
 * that LOOKS like a report and carries no results. A patient who copies from a
 * report whose results are a pasted picture gets the letterhead, the name and
 * the dates, and nothing else. Counting characters calls that a success.
 *
 * Two earlier versions of this logic were wrong, and both were caught by
 * attacking them rather than by testing that they worked:
 *   counting digits        - a letterhead's phone, GST and barcode numbers
 *                            scored 37 "results" while every real one was missing
 *   counting dashed pairs  - "020-2553" and "R-2026-114523" read as ranges
 *
 * What a result looks like, and a letterhead never does:
 *   a reference range   13.0 - 17.0   150 - 410
 *   a value and a unit  9.2 g/dL      7.8 %
 * Those two cover each other: some reports print no ranges, and some print
 * units this does not know.
 *
 * Nothing here sends or stores anything. It is arithmetic on a string.
 */

// Units seen on Indian and international lab reports. Not exhaustive on
// purpose: a unit this misses costs a patient a cautious message, not a wrong
// one, and ranges usually carry the same report anyway.
const UNITS = String.raw`g/dL|mg/dL|mg/L|g/L|mmol/L|umol/L|µmol/L|mEq/L|IU/L|U/L|mIU/L|ng/mL|pg/mL|ug/dL|µg/dL|ng/dL|fL|pg|%|10\^?\d\s*\/?\s*[uµ]?L|cells\/[uµ]L|\/[uµ]L|\/cumm|mm\/hr|mL\/min`;

// A range is printed with decimals on both sides, or with spaces around the
// dash. A phone number has neither. The dash may be a hyphen or an en dash.
const RANGE = new RegExp(String.raw`\d+\.\d+\s*[-\u2013]\s*\d+\.\d+|\b\d+\s+[-\u2013]\s+\d+\b`, 'g');
const VALUE_UNIT = new RegExp(String.raw`\d+\.?\d*\s*(?:${UNITS})(?![A-Za-z])`, 'g');

export type ReadKind = 'empty' | 'noResults' | 'fewResults' | 'readable';

export type ReadResult = {
  kind: ReadKind;
  /** How many result-shaped things were found. Shown to the patient so they can check it against their report. */
  found: number;
  /** Characters of actual content, whitespace removed. */
  characters: number;
};

/** How many results must be found before the text is treated as a whole report. */
const ENOUGH = 4;

export function readReportText(input: string): ReadResult {
  const text = typeof input === 'string' ? input : '';
  const characters = text.replace(/\s/g, '').length;

  if (characters < 20) {
    return {kind: 'empty', found: 0, characters};
  }

  // Counted per line, because that is what a patient counts. One row of a
  // report usually carries both a value with its unit and a reference range;
  // counting the patterns instead would report eight results for a report
  // showing four, and the page asks the patient to check this number against
  // their own copy. A number they cannot reconcile is worse than none.
  let found = 0;
  for (const line of text.split(/\r?\n/)) {
    RANGE.lastIndex = 0;
    VALUE_UNIT.lastIndex = 0;
    if (RANGE.test(line) || VALUE_UNIT.test(line)) found += 1;
  }

  if (found === 0) return {kind: 'noResults', found, characters};
  if (found < ENOUGH) return {kind: 'fewResults', found, characters};
  return {kind: 'readable', found, characters};
}
