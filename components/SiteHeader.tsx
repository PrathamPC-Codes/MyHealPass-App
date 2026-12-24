import {getTranslations} from 'next-intl/server';
import {Link} from '@/i18n/navigation';
import {Container} from './Container';
import {LanguageSwitcher} from './LanguageSwitcher';

export async function SiteHeader() {
  const t = await getTranslations('Meta');
  const nav = await getTranslations('Nav');

  return (
    <header className="border-b border-border">
      {/*
        The height must not depend on how wide the text turns out to be.
        `flex-wrap` made it depend on exactly that: the language pills carry
        Devanagari, and when those faces finished loading the pills grew, the
        row wrapped, and the header went from 79px to 139px — shoving the whole
        page down after the reader had started reading. It measured 0.33 on
        Cumulative Layout Shift against a budget of 0.05.

        So the two shapes are now chosen by width alone, which is known before
        a single glyph is drawn: stacked below `sm`, one fixed-height row above
        it. The website's header solved the same problem with a plain `h-16`,
        and this is that idea with a second row for narrow screens.
      */}
      <Container className="flex flex-col gap-2 py-3 sm:h-16 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:py-0">
        <Link
          href="/"
          aria-label={nav('home')}
          className="inline-flex min-h-11 items-center gap-2.5"
        >
          <span
            aria-hidden="true"
            className="grid h-8 w-8 place-items-center rounded-md bg-primary text-on-primary"
          >
            {/* The same mark as the website: a bookmark, for a report kept. */}
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M6 3h12v18l-6-4-6 4V3z" strokeLinejoin="round" />
            </svg>
          </span>
          <span className="text-lg font-bold tracking-tight">{t('appName')}</span>
        </Link>
        <LanguageSwitcher />
      </Container>
    </header>
  );
}
