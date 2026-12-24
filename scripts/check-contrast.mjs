import fs from 'node:fs';

const tokens = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const C = tokens.color;

const hex = (h) => {
  const n = h.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255);
};
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const L = (h) => {
  const [r, g, b] = hex(h).map(lin);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [x, y] = [L(a), L(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

/*
 * Pairs the design system actually uses.
 *
 * The light-mode backgrounds are the paper ramp, not neutral-0: the page has
 * not been pure white since the paper tokens went in, and a checker reading a
 * colour the site no longer paints would pass everything while proving
 * nothing. White stays only where it is really white — the text on a violet
 * button and on a mint one.
 */
const pairs = [
  ['body text on page (light)',      C.neutral['900'], C.paper.page],
  ['muted text on page (light)',     C.neutral['600'], C.paper.page],
  ['body text on surface (light)',   C.neutral['900'], C.paper.tint],
  ['brand text on page (light)',     C.brand['700'],   C.paper.page],
  // The mint accent as text: used where something has become clear or done
  // (the India clock in the hero, a confirmed step). Verified on surface as
  // well as on the page, because that is where it actually sits.
  ['accent text on page (light)',     C.accent['700'],  C.paper.page],
  ['accent text on surface (light)',  C.accent['700'],  C.paper.tint],
  // paper.strong is what a row turns while it is pressed, and what a nav item
  // turns on hover, so text sits on it in a real state of the page.
  ['body text on pressed row (light)',  C.neutral['900'], C.paper.strong],
  ['muted text on pressed row (light)', C.neutral['600'], C.paper.strong],
  ['white on primary button',        C.neutral['0'],   C.brand['600']],
  ['white on accent button',         C.neutral['0'],   C.accent['700']],
  ['brand-700 on brand-50 chip',     C.brand['700'],   C.brand['50']],
  ['accent-800 on accent-50 chip',   C.accent['800'],  C.accent['50']],
  // The report page's three answer panels, and the box a patient pastes into.
  // These were measured and comfortably clear, but were not under this check
  // until they had been: they passed because the tokens are well chosen, not
  // because anything verified them. A patient reading one of these panels is
  // being told whether their report could be read, so it has to stay legible
  // whatever the tokens do next.
  ['accent-900 on accent-50 panel',  C.accent['900'],  C.accent['50']],
  ['body text on paste box',         C.neutral['900'], C.neutral['0']],
  ['placeholder on paste box',       C.neutral['600'], C.neutral['0']],
  ['success on page',                C.semantic.success, C.paper.page],
  ['warning on page',                C.semantic.warning, C.paper.page],
  ['danger on page',                 C.semantic.danger,  C.paper.page],
  ['info on page',                   C.semantic.info,    C.paper.page],
  ['focus ring on page',             C.brand['600'],   C.paper.page],

  ['body text on page (dark)',       C.neutral['100'], C.neutral['950']],
  ['muted text on page (dark)',      C.neutral['400'], C.neutral['950']],
  ['body text on surface (dark)',    C.neutral['100'], C.neutral['900']],
  ['brand text on page (dark)',      C.brand['300'],   C.neutral['950']],
  ['accent text on page (dark)',     C.accent['300'],  C.neutral['950']],
  ['accent text on surface (dark)',  C.accent['300'],  C.neutral['900']],
  ['neutral-950 on primary (dark)',  C.neutral['950'], C.brand['400']],
  ['neutral-950 on accent (dark)',   C.neutral['950'], C.accent['300']],
  ['brand-200 on brand-900 chip',    C.brand['200'],   C.brand['900']],
  ['accent-200 on accent-900 chip',  C.accent['200'],  C.accent['900']],
  ['focus ring on page (dark)',      C.brand['300'],   C.neutral['950']]
];

// Non-text pairs. WCAG 1.4.11 asks 3:1 for the edge of a control a person has to
// find; a plain divider only has to be visible at all.
const nonText = [
  ['control border on page (light)',  C.neutral['500'], C.paper.page,     3.0],
  ['control border on page (dark)',   C.neutral['400'], C.neutral['950'], 3.0],
  ['divider on page (light)',         C.paper.line,     C.paper.page,     1.3],
  // The harder of the two: a rule on the tinted bands, where the background
  // is already closer to the rule's own lightness.
  ['divider on surface (light)',      C.paper.line,     C.paper.tint,     1.3],
  ['divider on page (dark)',          C.neutral['800'], C.neutral['950'], 1.3]
];

let fails = 0;
for (const [name, fg, bg] of pairs) {
  const r = ratio(fg, bg);
  // 4.5 is WCAG AA for normal text; 3.0 is AA for large text and UI borders.
  const ok = r >= 4.5;
  const large = r >= 3.0;
  const verdict = ok ? 'AA' : large ? 'AA-large only' : 'FAIL';
  if (!ok) fails++;
  console.log(
    `${verdict.padEnd(14)} ${r.toFixed(2).padStart(5)}:1  ${name}  (${fg} on ${bg})`
  );
}
console.log();
for (const [name, fg, bg, min] of nonText) {
  const r = ratio(fg, bg);
  const ok = r >= min;
  if (!ok) fails++;
  console.log(
    `${(ok ? 'OK' : 'FAIL').padEnd(14)} ${r.toFixed(2).padStart(5)}:1  ${name}  (needs ${min})`
  );
}

console.log(`\n${pairs.length - fails}/${pairs.length} text pairs meet AA; ${nonText.length} non-text pairs checked.`);
if (fails) process.exit(1);
