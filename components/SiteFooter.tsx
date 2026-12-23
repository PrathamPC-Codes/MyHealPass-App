import {getLocale, getTranslations} from 'next-intl/server';
import {Container} from './Container';
import {websiteLink} from '@/lib/websiteLinks';

export async function SiteFooter() {
  const t = await getTranslations('Footer');
  const locale = await getLocale();
  const home = websiteLink('/', locale);

  return (
    <footer className="mt-auto border-t border-border bg-surface">
      <Container className="flex flex-wrap items-center justify-between gap-4 py-6">
        <p className="text-sm text-fg-muted">{t('draft')}</p>
        {/* No link at all rather than one that goes nowhere: the website may
            not be configured in this build, and a dead link in a medical
            product costs more trust than a missing one. */}
        {home ? (
          <a
            href={home}
            className="flex min-h-11 items-center text-sm font-semibold text-primary underline-offset-4 hover:underline"
          >
            {t('website')}
          </a>
        ) : null}
      </Container>
    </footer>
  );
}
