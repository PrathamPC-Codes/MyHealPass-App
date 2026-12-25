/*
 * Refuses any part of an explanation that is not in the patient's own report.
 *
 * Why this exists, and why it exists before the explanation does: published
 * figures for medical summarisation put hallucination around 1.47% and
 * omission around 3.45%, and the errors are not obvious nonsense. They are
 * subtle distortions — a value shifted, a finding that belongs to a different
 * test. A fabricated haemoglobin reaching a frightened patient is the worst
 * thing this product could do, so the defence is built and proved before the
 * first model response ever arrives, rather than written in a hurry beside the
 * feature it is meant to police.
 *
 * The rule from docs/PROJECT_BRIEF.md: quote, then explain, and drop anything
 * whose quote is not in the source. That rule alone has a hole, and the hole is
 * the reason for the third check below.
 */

export type ExplanationItem = {
  /** Copied from the patient's report, not paraphrased. */
  readonly quote: string;
  /** What that line means, in plain language. */
  readonly plain: string;
};

export type AnchorResult = {
  /** The items that survived, in the order given. */
  readonly kept: ExplanationItem[];
  /** Why each refused item was refused, for the record and for the tests. */
  readonly refused: ReadonlyArray<{item: ExplanationItem; because: string}>;
};

/*
 * Whitespace only. Reports are laid out in columns, so the same line can arrive
 * with one space or fifteen, and matching on raw text would refuse quotes that
 * are perfectly honest. Nothing else is normalised: not digits, not decimal
 * points, not case. A model copying a line should be able to copy it exactly,
 * and if it cannot, that is worth knowing rather than smoothing over.
 *
 * This is the one setting here that may need to change once a real model is
 * connected, and it must be changed by measuring what the model actually does,
 * never by guessing that it is too strict.
 */
const flatten = (s: string) => s.replace(/\s+/g, ' ').trim();

/** Numeric tokens, whole: 9.2 and 148, not the 9 inside 9.2. */
const numbers = (s: string) => [...s.matchAll(/\d+(?:\.\d+)?/g)].map((m) => m[0]);

/*
 * A quote has to carry the fact it is anchoring, and length does not test that.
 * The first version of this used a minimum of 8 characters, and "Haemoglobin"
 * — eleven characters, appearing in almost every blood report, anchoring
 * nothing — walked straight through it. The test caught it.
 *
 * What makes a quote carry a fact is that it holds the DATA. A line explaining
 * a result has a value in it. So a quote must contain a number, and must be
 * long enough to hold a label beside it: "9.2" alone does not say which test it
 * belongs to.
 *
 * This also closes a second hole. Without it, a bare term could be quoted
 * honestly and a clinical judgement with no numbers in it attached to the
 * side — "your haemoglobin is dangerously low" — which the numeric rule below
 * would not catch, because there is no number in it to catch.
 *
 * The cost is that a finding written as prose with no values, as a radiology
 * report has, is refused. Phase 1 reads reports with values (see
 * docs/PRODUCT_FACTS.md), and refusing a line a patient can still read on
 * their own report is better than passing an unanchored judgement.
 */
const SHORTEST_USEFUL_QUOTE = 8;

export function anchor(report: string, items: readonly ExplanationItem[]): AnchorResult {
  const haystack = flatten(report);
  const kept: ExplanationItem[] = [];
  const refused: Array<{item: ExplanationItem; because: string}> = [];

  for (const item of items) {
    const quote = flatten(item.quote);

    // Two separate reasons, reported separately. A message that names the
    // wrong fault sends the next person hunting something that is not there.
    if (numbers(quote).length === 0) {
      refused.push({item, because: 'the quote carries no value, so it anchors nothing'});
      continue;
    }
    if (quote.length < SHORTEST_USEFUL_QUOTE) {
      refused.push({item, because: 'the quote is too short to say which test the value belongs to'});
      continue;
    }

    if (!haystack.includes(quote)) {
      refused.push({item, because: 'the quote is not in the report'});
      continue;
    }

    /*
     * The hole in the rule above, closed.
     *
     * A quote can be genuine and the sentence beside it still invented: quote
     * "Haemoglobin 9.2 g/dL" honestly, then write "your haemoglobin is 5.1,
     * which is dangerously low". The quote anchors; the claim does not. So
     * every number the explanation states must appear in the quote it is
     * explaining. A number is allowed to be shortened — "9" against "9.2" is a
     * rounding — but it may not be a number the quote does not contain.
     */
    const invented = numbers(item.plain).filter((n) => !quote.includes(n));
    if (invented.length > 0) {
      refused.push({
        item,
        because: `the explanation states ${invented.join(', ')}, which the quote does not contain`
      });
      continue;
    }

    kept.push(item);
  }

  return {kept, refused};
}
