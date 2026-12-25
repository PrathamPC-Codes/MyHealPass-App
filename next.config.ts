import type {NextConfig} from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

/*
 * Where the app sits on its host.
 *
 * GitHub Pages serves a project site from a sub-folder named after the
 * repository — https://user.github.io/MyHealPass-App/ — so every link and
 * every asset needs that prefix. Set BASE_PATH to "/MyHealPass-App" for that.
 * Leave it empty when the app is served from the root of its own domain.
 *
 * It is read at BUILD time, like the NEXT_PUBLIC_ addresses, so changing it
 * means building and deploying again.
 */
const rawBasePath = (process.env.BASE_PATH ?? '').trim().replace(/\/+$/, '');
if (rawBasePath && !rawBasePath.startsWith('/')) {
  throw new Error(`BASE_PATH must start with "/" — got ${JSON.stringify(rawBasePath)}`);
}
/*
 * Say so when it is missing.
 *
 * A build with no BASE_PATH is correct for a custom domain and wrong for
 * GitHub Pages, and the two look identical until the browser asks for
 * /_next/... instead of /MyHealPass-App/_next/... and gets a 404 for every
 * script and stylesheet. The page then renders as unstyled HTML, which looks
 * like a broken stylesheet rather than a missing variable, and sends whoever
 * is looking at it hunting in the wrong place. It cost an afternoon twice in
 * one day. One line is cheaper.
 */
if (!rawBasePath) {
  console.warn(
    '\n  BASE_PATH is not set. This build serves from the root of a domain.' +
    '\n  For GitHub Pages, build with: BASE_PATH=/MyHealPass-App\n'
  );
}
const basePath = rawBasePath;

/*
 * The app is a static export, exactly like the website.
 *
 * It was briefly built to run on a server, because milestone A5 — reading a
 * patient's report and explaining it — needs one: the model's key has to stay
 * out of the browser. That is still true, and it is still coming.
 *
 * But A1 to A4 need no server at all. Accounts can be handled by the backend
 * directly from the browser, and when A5 arrives the one call that needs a
 * secret can run as a function belonging to that same backend. So the server
 * is deferred to the milestone that genuinely needs it, rather than carried
 * now as a second host, a second account and a second thing to understand.
 *
 * What this costs: a static host cannot redirect, so the five pages in
 * public/ do that work instead. What it saves: the app deploys exactly the
 * way the website does.
 */
const nextConfig: NextConfig = {
  // The host serves plain files, so every page is pre-rendered to HTML.
  output: 'export',
  ...(basePath ? {basePath, assetPrefix: basePath} : {}),
  // Matches the website, so a path written in one repository works in the
  // other: /en/signup/ rather than /en/signup.
  trailingSlash: true,
  // No Next.js image server exists in a static export.
  images: {unoptimized: true},
  typedRoutes: true
};

const withNextIntl = createNextIntlPlugin();

export default withNextIntl(nextConfig);
