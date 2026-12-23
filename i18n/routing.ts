import {defineRouting} from 'next-intl/routing';

export const routing = defineRouting({
  locales: ['en', 'hi', 'mr'],
  defaultLocale: 'en',
  // Every URL carries its locale: /en/..., /hi/..., /mr/...
  // Required here because a static export has no middleware to negotiate one.
  localePrefix: 'always'
});

export type Locale = (typeof routing.locales)[number];
