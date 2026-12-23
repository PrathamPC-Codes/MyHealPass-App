/*
 * The website compiles Tailwind through a Turbopack loader rule, which suits a
 * static export. This app uses the PostCSS plugin instead: it is the path the
 * Cloudflare adapter's build understands, and it produces the same stylesheet
 * from the same source.
 */
const config = {
  plugins: {
    '@tailwindcss/postcss': {}
  }
};

export default config;
