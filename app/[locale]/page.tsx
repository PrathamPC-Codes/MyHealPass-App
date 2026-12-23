import {getTranslations, setRequestLocale} from 'next-intl/server';
import {Container} from '@/components/Container';
import {routing} from '@/i18n/routing';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

export default async function Home({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Home');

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
    </Container>
  );
}
