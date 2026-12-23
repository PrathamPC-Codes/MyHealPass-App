#!/usr/bin/env node
/**
 * Catches colour utilities that name a token which does not exist.
 *
 * Tailwind does not complain about `text-accent-strong` when there is no
 * `accent-strong`: it simply emits nothing, the element inherits whatever
 * colour it would have had, and the page looks almost right. That is a bug
 * that survives review precisely because it is almost invisible — it cost us
 * a wrong-coloured underline on the report explorer, found only by reading a
 * computed style in a browser.
 *
 * So: collect every colour this design system actually defines, then read
 * every colour utility written in the components and pages and fail on any
 * name that is not one of them.
 */
import {readdirSync, readFileSync, statSync} from 'node:fs';
import {join, relative} from 'node:path';

const CSS = 'app/globals.css';
const ROOTS = ['app', 'components'];

// Utilities whose value is a colour from the theme.
const PREFIXES = [
  'text',
  'bg',
  'border',
  'decoration',
  'fill',
  'stroke',
  'ring',
  'outline',
  'shadow',
  'from',
  'via',
  'to',
  'accent',
  'caret',
  'divide',
  'placeholder'
];

// Tailwind ships these regardless of the theme.
const BUILT_IN = new Set([
  'inherit',
  'current',
  'currentColor',
  'transparent',
  'black',
  'white',
  'none',
  'auto'
]);

const css = readFileSync(CSS, 'utf8');

// Every --color-* the theme declares, in @theme and @theme inline alike.
const defined = new Set(
  Array.from(css.matchAll(/--color-([a-z0-9-]+)\s*:/gi)).map((match) => match[1])
);

if (defined.size === 0) {
  console.error(`No --color-* custom properties found in ${CSS}. Has it moved?`);
  process.exit(1);
}

function sourceFiles(dir) {
  const found = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) found.push(...sourceFiles(full));
    else if (/\.(tsx|ts)$/.test(entry)) found.push(full);
  }
  return found;
}

const problems = [];
let checked = 0;

for (const root of ROOTS) {
  for (const file of sourceFiles(root)) {
    const text = readFileSync(file, 'utf8');
    text.split('\n').forEach((line, index) => {
      // Only look inside quoted strings, which is where class names live.
      for (const quoted of line.matchAll(/'([^']*)'|"([^"]*)"/g)) {
        const value = quoted[1] ?? quoted[2] ?? '';
        if (!/[a-z]-[a-z]/.test(value)) continue;

        for (const token of value.split(/\s+/)) {
          // Strip any variant prefixes: hover:, sm:, group-hover: and so on.
          const bare = token.includes(':') ? token.slice(token.lastIndexOf(':') + 1) : token;
          const match = bare.match(/^-?([a-z]+)-(.+)$/);
          if (!match) continue;

          const [, prefix, rest] = match;
          if (!PREFIXES.includes(prefix)) continue;
          // Arbitrary values, opacity modifiers and numeric scales are not
          // theme colour names: text-[#fff], bg-white/50, text-sm, p-2.
          if (rest.startsWith('[') || rest.includes('/') || /^\d/.test(rest)) continue;
          if (BUILT_IN.has(rest)) continue;

          if (defined.has(rest)) {
            checked += 1;
            continue;
          }

          // Most of these prefixes are shared with utilities that have
          // nothing to do with colour — text-lg is a size, border-t a side,
          // shadow-lg a depth. Guessing at that whole vocabulary would be a
          // losing game, so narrow to the mistake actually worth catching:
          // a name that extends a colour this system defines.
          //
          //   accent-strong → "accent" is a colour, "accent-strong" is not → bug
          //   text-lg       → "lg" is not a colour                         → size
          const stem = rest.split('-')[0];
          if (!defined.has(stem)) continue;

          checked += 1;
          problems.push(
            `${relative('.', file)}:${index + 1}  ${bare} — ` +
              `"${stem}" is a colour but "${rest}" is not`
          );
        }
      }
    });
  }
}

console.log(
  `Checked ${checked} colour utilities against ${defined.size} defined colours.`
);

if (problems.length > 0) {
  console.error(`\n${problems.length} unknown colour name${problems.length === 1 ? '' : 's'}:`);
  for (const problem of problems) console.error(`  ${problem}`);
  console.error(
    '\nTailwind emits nothing for these, so the element silently keeps the ' +
      'colour it inherited. Use a name from app/globals.css.'
  );
  process.exit(1);
}

console.log('Every colour utility names a colour that exists.');
