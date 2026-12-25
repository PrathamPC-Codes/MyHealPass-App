import {getLocale, getTranslations} from 'next-intl/server';
import {Container} from './Container';
import {websiteLink} from '@/lib/websiteLinks';
import {Link} from '@/i18n/navigation';

/*
 * The page shown wherever the website links to something that is not built.
 *
 * It says plainly that the thing is not ready, and it carries no form — no
 * disabled input, no greyed-out button. A form that cannot be submitted reads
 * as broken software; a sentence reads as work in progress, which is the
 * truth. It is also the only honest option for a product that asks people to
 * trust it with a medical report.
 */
export async function Building({
  titleKey,
  bodyKey
}: {
  titleKey: 'signupTitle' | 'loginTitle' | 'doctorsTitle';
  bodyKey: 'signupBody' | 'loginBody' | 'doctorsBody';
}) {
  const t = await getTranslations('Building');
  const locale = await getLocale();
  const about = websiteLink('/', locale);

  return (
    <Container className="py-16 sm:py-24">
      <p className="font-display text-sm font-semibold uppercase text-primary">
        {t('eyebrow')}
      </p>
      <h1 className="mt-3 max-w-2xl font-display text-3xl font-semibold leading-tight tracking-tight text-balance sm:text-4xl">
        {t(titleKey)}
      </h1>
      <p className="mt-5 max-w-prose text-lg leading-relaxed text-fg-muted">
        {t(bodyKey)}
      </p>

      {/*
        * What a visitor can actually do, which until now was only "read the
        * website". Two pages of this app work, and a page that says a thing is
        * not ready without saying what IS ready leaves the visitor nowhere.
        * Measured before this changed: 12 of 18 live pages led nowhere inside
        * the app at all.
        */}
      <div className="mt-10 border-t border-border pt-6">
        <h2 className="font-display text-lg font-semibold tracking-tight">{t('whatNow')}</h2>

        <ul className="mt-4 space-y-5">
          <li>
            <Link
              href="/reports/example"
              className="inline-flex min-h-11 items-center font-semibold text-primary underline-offset-4 hover:underline"
            >
              {t('seeExample')}
            </Link>
            <p className="mt-1 max-w-prose text-fg-muted">{t('seeExampleBody')}</p>
          </li>
          <li>
            <Link
              href="/reports/new"
              className="inline-flex min-h-11 items-center font-semibold text-primary underline-offset-4 hover:underline"
            >
              {t('tryReport')}
            </Link>
            <p className="mt-1 max-w-prose text-fg-muted">{t('tryReportBody')}</p>
          </li>
          {about ? (
            <li>
              <a
                href={about}
                className="inline-flex min-h-11 items-center font-semibold text-primary underline-offset-4 hover:underline"
              >
                {t('readWebsite')}
              </a>
              <p className="mt-1 max-w-prose text-fg-muted">{t('readWebsiteBody')}</p>
            </li>
          ) : null}
        </ul>
      </div>
    </Container>
  );
}
