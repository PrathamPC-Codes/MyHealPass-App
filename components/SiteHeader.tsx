import {getTranslations} from 'next-intl/server';
import {Link} from '@/i18n/navigation';
import {Container} from './Container';
import {LanguageSwitcher} from './LanguageSwitcher';

export async function SiteHeader() {
  const t = await getTranslations('Meta');
  const nav = await getTranslations('Nav');

  return (
    <header className="border-b border-border">
      <Container className="flex flex-wrap items-center justify-between gap-4 py-3">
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
