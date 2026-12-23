import {getLocale, getTranslations} from 'next-intl/server';
import {Container} from './Container';
import {websiteLink} from '@/lib/websiteLinks';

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
  titleKey: 'signupTitle' | 'loginTitle' | 'reportTitle' | 'doctorsTitle';
  bodyKey: 'signupBody' | 'loginBody' | 'reportBody' | 'doctorsBody';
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

      {about ? (
        <div className="mt-10 border-t border-border pt-6">
          <h2 className="font-display text-lg font-semibold tracking-tight">
            {t('whatNow')}
          </h2>
          <p className="mt-2 max-w-prose text-fg-muted">{t('readWebsiteBody')}</p>
          <a
            href={about}
            className="mt-2 inline-flex min-h-11 items-center font-semibold text-primary underline-offset-4 hover:underline"
          >
            {t('readWebsite')}
          </a>
        </div>
      ) : null}
    </Container>
  );
}
