import type {NextConfig} from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

/*
 * The app is server-rendered. The website is not.
 *
 * The website is a static export: every page is a file, and a plain host
 * serves it. This app cannot be, because it has accounts and because a report
 * is read inside a request and never written down (docs/ARCHITECTURE.md
 * section 3) — both need a server.
 *
 * That is the only deliberate difference between the two builds. Versions,
 * tokens, languages and checks are deliberately identical, so that one person
 * can move between the repositories without changing how they think.
 */
const nextConfig: NextConfig = {
  // Matches the website, so a path written in one repository works in the
  // other: /en/signup/ rather than /en/signup.
  trailingSlash: true,
  typedRoutes: true
};

const withNextIntl = createNextIntlPlugin();

export default withNextIntl(nextConfig);
