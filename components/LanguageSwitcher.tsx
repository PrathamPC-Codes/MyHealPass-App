'use client';

import {useLocale, useTranslations} from 'next-intl';
import {usePathname, Link} from '@/i18n/navigation';
import {routing} from '@/i18n/routing';

const names: Record<string, string> = {
  en: 'English',
  hi: 'हिन्दी',
  mr: 'मराठी'
};

/*
 * Each pill is a real link to the same page in another language, not a button
 * that swaps text. That matters here more than on most sites: a patient may
 * send the address to a relative who reads a different language, and the
 * language has to travel with the link.
 *
 * min-h-11 is 44px, a thumb. The pill looks the same as it would at its
 * natural height; the box around the label is what grew.
 */
export function LanguageSwitcher() {
  const pathname = usePathname();
  const active = useLocale();
  const t = useTranslations('Nav');

  return (
    <nav aria-label={t('language')}>
      <ul className="flex items-center gap-1 rounded-pill border border-border bg-surface p-1">
        {routing.locales.map((locale) => {
          const current = locale === active;
          return (
            <li key={locale}>
              <Link
                href={pathname}
                locale={locale}
                lang={locale}
                hrefLang={locale}
                aria-current={current ? 'true' : undefined}
                className={
                  'flex min-h-11 items-center rounded-pill px-3.5 text-sm font-semibold transition-[background-color,color] duration-150 ' +
                  (current
                    ? 'bg-primary text-on-primary'
                    : 'text-fg-muted hover:bg-surface-strong hover:text-fg')
                }
              >
                {names[locale] ?? locale}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
