import {getTranslations, setRequestLocale} from 'next-intl/server';
import {Container} from '@/components/Container';
import {routing} from '@/i18n/routing';
import {Link} from '@/i18n/navigation';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

export default async function Home({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Home');
  // The two working pages describe themselves in the Building namespace, so
  // the home page and every placeholder word them identically.
  const tb = await getTranslations('Building');

  return (
    <Container className="py-16 sm:py-24">
      <h1 className="max-w-2xl font-display text-3xl font-semibold leading-tight tracking-tight text-balance sm:text-4xl">
        {t('title')}
      </h1>
      <p className="mt-5 max-w-prose text-lg leading-relaxed text-fg-muted">
        {t('body')}
      </p>
      {/*
        Said on the page rather than in a policy, because this is the moment a
        patient decides whether to trust the product. It is also true: nothing
        in this milestone has a form, a database or a model behind it.
      */}
      <p className="mt-6 max-w-prose border-l-2 border-accent pl-4 text-fg">
        {t('noData')}
      </p>

      {/*
        The front door used to lead nowhere. Measured on the live site: zero
        links inside <main> on all three home pages, while two pages of the app
        worked perfectly well behind them. A visitor who arrives and is told
        only that the product is being built has been given a wall.

        The example comes first on purpose. It needs nothing from the visitor,
        and it shows the app refusing a result that was not in the report —
        which is the thing worth trusting. Pasting a real report comes second,
        because that asks a patient for something.
      */}
      <section className="mt-12 border-t border-border pt-8">
        <h2 className="font-display text-xl font-semibold tracking-tight">{t('openNow')}</h2>
        <ul className="mt-5 space-y-6">
          <li>
            <Link
              href="/reports/example"
              className="inline-flex min-h-11 items-center font-display text-lg font-semibold text-primary underline-offset-4 hover:underline"
            >
              {tb('seeExample')}
            </Link>
            <p className="mt-1 max-w-prose text-fg-muted">{tb('seeExampleBody')}</p>
          </li>
          <li>
            <Link
              href="/reports/new"
              className="inline-flex min-h-11 items-center font-display text-lg font-semibold text-primary underline-offset-4 hover:underline"
            >
              {tb('tryReport')}
            </Link>
            <p className="mt-1 max-w-prose text-fg-muted">{tb('tryReportBody')}</p>
          </li>
        </ul>
      </section>

      <section className="mt-12 border-t border-border pt-8">
        <h2 className="font-display text-xl font-semibold tracking-tight">{t('notOpenTitle')}</h2>
        <p className="mt-2 max-w-prose text-fg-muted">{t('notOpenBody')}</p>
      </section>
    </Container>
  );
}
