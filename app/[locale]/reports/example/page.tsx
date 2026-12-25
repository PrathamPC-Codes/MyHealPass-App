import {getTranslations, setRequestLocale} from 'next-intl/server';
import {Link} from '@/i18n/navigation';
import {Container} from '@/components/Container';
import {anchor, type ExplanationItem} from '@/lib/anchoring';
import {routing, type Locale} from '@/i18n/routing';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

/*
 * An example of what an explanation will look like, with nothing invented
 * about a real person: the report below is fictional and its patient is named
 * SPECIMEN, EXAMPLE. It exists so the shape of the feature can be judged — and
 * the medical wording corrected by a pharmacist — before a single rupee is
 * spent on a model provider.
 *
 * The report is in English because Indian laboratory reports are in English.
 * Only the plain-language part is translated, which is also what will happen
 * when the real explanation arrives.
 */
const EXAMPLE_REPORT = `EXAMPLE DIAGNOSTICS
Patient Name : SPECIMEN, EXAMPLE
Haemoglobin              9.2    g/dL      13.0 - 17.0
Total Leucocyte Count   11.8    10^3/uL   4.0 - 10.0
Platelet Count           148    10^3/uL   150 - 410
Serum Creatinine        1.42    mg/dL     0.70 - 1.30
HbA1c                    7.8    %         4.0 - 5.6`;

export default async function ExamplePage({params}: {params: Promise<{locale: Locale}>}) {
  const {locale} = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Example');

  /*
   * The last item is in here on purpose. Its quote is not in the report above,
   * which is exactly what a model inventing a result looks like, and the page
   * below shows it being refused. Demonstrating the guard matters more than a
   * tidy example, because the guard is the part of this product that has to be
   * trusted.
   */
  const drafted: ExplanationItem[] = [
    {quote: 'Haemoglobin              9.2    g/dL      13.0 - 17.0', plain: t('i1')},
    {quote: 'Total Leucocyte Count   11.8    10^3/uL   4.0 - 10.0', plain: t('i2')},
    {quote: 'Platelet Count           148    10^3/uL   150 - 410', plain: t('i3')},
    {quote: 'Serum Creatinine        1.42    mg/dL     0.70 - 1.30', plain: t('i4')},
    {quote: 'HbA1c                    7.8    %         4.0 - 5.6', plain: t('i5')},
    {quote: 'Vitamin D                12.4   ng/mL     30 - 100', plain: t('iInvented')}
  ];

  const {kept, refused} = anchor(EXAMPLE_REPORT, drafted);

  // The layout already provides the one <main> on this page.
  return (
    <Container className="py-16">
      <p className="inline-block rounded border border-paper-line bg-paper-tint px-2 py-1 text-sm font-semibold text-fg-muted">
        {t('badge')}
      </p>
      <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight sm:text-4xl">{t('title')}</h1>
      <p className="mt-4 max-w-prose text-lg text-fg-muted">{t('intro')}</p>

      <h2 className="mt-12 font-display text-xl font-semibold tracking-tight">{t('reportTitle')}</h2>
      <p className="mt-2 max-w-prose text-fg-muted">{t('reportNote')}</p>
      <pre className="mt-4 overflow-x-auto rounded border border-border bg-neutral-0 p-4 font-mono text-sm leading-relaxed">
        {EXAMPLE_REPORT}
      </pre>

      <h2 className="mt-12 font-display text-xl font-semibold tracking-tight">{t('explainTitle')}</h2>
      <ol className="mt-6 space-y-8">
        {kept.map((item) => (
          <li key={item.quote}>
            {/* The line from the report comes first, so the patient can find it on their own copy. */}
            <pre className="overflow-x-auto border-l-2 border-accent-300 bg-accent-50 py-2 pl-4 font-mono text-sm text-accent-900">
              {item.quote.replace(/\s+/g, ' ').trim()}
            </pre>
            <p className="mt-3 max-w-prose text-fg-muted">{item.plain}</p>
          </li>
        ))}
      </ol>

      {refused.length > 0 && (
        <section className="mt-10 rounded border border-paper-line bg-paper-tint p-5">
          <h2 className="font-display text-lg font-semibold tracking-tight">{t('droppedTitle')}</h2>
          <p className="mt-2 max-w-prose text-fg-muted">
            {t('droppedBody', {count: refused.length, shown: String(refused.length)})}
          </p>
        </section>
      )}

      <section className="mt-12 border-t border-border pt-6">
        <h2 className="font-display text-lg font-semibold tracking-tight">{t('limitTitle')}</h2>
        <p className="mt-2 max-w-prose text-fg-muted">{t('limitBody')}</p>
        <p className="mt-6">
          <Link href="/reports/new" className="inline-flex min-h-11 items-center font-semibold text-accent-800 underline underline-offset-4">
            {t('backToPaste')}
          </Link>
        </p>
      </section>
    </Container>
  );
}
