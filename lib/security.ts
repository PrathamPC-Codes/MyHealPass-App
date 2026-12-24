/*
 * The Content Security Policy this app is served with.
 *
 * Why it matters more here than for most sites: this app and the information
 * website share one origin, prathampc-codes.github.io, and browser storage is
 * scoped to an origin rather than a path. That was measured, not assumed — a
 * value written on the app's path was read back from the website's. So any
 * script that ever runs on this origin can reach everything stored by either
 * site. A policy that refuses to run a script the app did not ship is the
 * cheapest defence available against that, and the only one that does not
 * depend on remembering to be careful.
 *
 * Delivered as a meta element because GitHub Pages serves no headers of its
 * own. Three directives are ignored when a policy arrives that way, by
 * specification: frame-ancestors, report-uri and sandbox. So this cannot stop
 * the app being framed by another site, and nothing on this host can — see
 * docs/ARCHITECTURE.md. It is a real limit of the address, recorded rather
 * than papered over.
 *
 * Each value below was tested by loading every page with the policy applied
 * and reading the console: anything not needed has been taken out.
 */
export const contentSecurityPolicy = [
  // Nothing loads from anywhere else unless a line below says otherwise.
  "default-src 'self'",
  // Fonts are self-hosted by next/font, so no third party is needed.
  "font-src 'self'",
  // data: is for the small inline images Next emits; no remote images at all.
  "img-src 'self' data:",
  // The app makes no requests off its own origin. When the explanation is
  // built, the model provider's host is added here and nowhere else, which
  // makes this line the list of everywhere a report could possibly go.
  "connect-src 'self'",
  // No plugins, no applets.
  "object-src 'none'",
  // A stray <base> tag could re-point every relative link on the page.
  "base-uri 'self'",
  // Nothing on this site submits a form anywhere. A patient's report is held
  // in the page and never posted, so this should refuse everything.
  "form-action 'none'"
].join('; ');
