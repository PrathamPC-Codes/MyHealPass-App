import {getTranslations, setRequestLocale} from 'next-intl/server';
import {Link} from '@/i18n/navigation';
import {Container} from '@/components/Container';
import {PasteReport} from '@/components/PasteReport';
import {routing} from '@/i18n/routing';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

/*
 * What this page does in this milestone, and what it does not.
 *
 * It answers one question: can your report be read as text? That is worth
 * answering on its own, because the way it fails is invisible. A report whose
 * results sit inside a picture copies as a letterhead and nothing else, and
 * anything that counts characters calls that a success. Measured here: such a
 * report yields a patient's name and the dates, and not one result.
 *
 * It does not explain the report. That needs a model provider, which is not
 * arranged. Rather than show a button that cannot work, the page says so.
 */
export default async function Page({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Report');

  return (
    <Container className="py-16 sm:py-24">
      <h1 className="max-w-2xl font-display text-3xl font-semibold leading-tight tracking-tight text-balance sm:text-4xl">
        {t('title')}
      </h1>
      <p className="mt-5 max-w-prose text-lg leading-relaxed text-fg-muted">
        {t('intro')}
      </p>

      <PasteReport />

      <div className="mt-12 border-t border-border pt-6">
        <h2 className="font-display text-lg font-semibold tracking-tight">
          {t('notOpenTitle')}
        </h2>
        <p className="mt-2 max-w-prose text-fg-muted">{t('notOpenBody')}</p>
        <p className="mt-4">
          <Link
            href="/reports/example"
            className="inline-flex min-h-11 items-center font-semibold text-accent-800 underline underline-offset-4"
          >
            {t('seeExample')}
          </Link>
        </p>
      </div>
    </Container>
  );
}
