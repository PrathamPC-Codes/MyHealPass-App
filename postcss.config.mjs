/*
 * The website compiles Tailwind through a Turbopack loader rule. This app uses
 * the PostCSS plugin, which is the framework-independent path and produces the
 * same stylesheet from the same source.
 *
 * The difference is left in place rather than tidied away. It was chosen when
 * the app was going to run on a server, and switching it now would mean
 * re-testing the whole stylesheet to gain nothing a reader can see. If the two
 * repositories ever need to share build configuration, this is the line to
 * reconcile.
 */
const config = {
  plugins: {
    '@tailwindcss/postcss': {}
  }
};

export default config;
