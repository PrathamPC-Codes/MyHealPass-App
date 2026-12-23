/**
 * Links back to the information website.
 *
 * The mirror image of the website's lib/appLinks.ts. That file refuses to emit
 * a dead link when this app's address is unknown; this one refuses for the
 * same reason, in the other direction. Both repositories deploy separately and
 * either can be live while the other is not, so neither may assume the other
 * exists.
 *
 * Read at build time, like every NEXT_PUBLIC_ value, so changing it means
 * building again.
 */
const RAW = (process.env.NEXT_PUBLIC_WEBSITE_URL ?? '').trim();

/** The website's origin with no trailing slash, or null when it is not set. */
export function websiteOrigin(): string | null {
  if (!RAW) return null;
  try {
    // Rejects a value that is not a real address rather than building a link
    // out of it: "localhost:3000" without a scheme would otherwise become a
    // relative path and send a patient somewhere inside this app.
    const url = new URL(RAW);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    return url.origin + url.pathname.replace(/\/+$/, '');
  } catch {
    return null;
  }
}

/**
 * A link to a page on the website, or null when the website's address is not
 * configured. A caller that gets null must show text rather than a link —
 * never an anchor that goes nowhere.
 */
export function websiteLink(path: string, locale: string): string | null {
  const origin = websiteOrigin();
  if (!origin) return null;
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${origin}/${encodeURIComponent(locale)}${clean}`;
}
