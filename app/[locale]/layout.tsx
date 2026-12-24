import type {Metadata} from 'next';
import type {ReactNode} from 'react';
import {notFound} from 'next/navigation';
import {hasLocale, NextIntlClientProvider} from 'next-intl';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {Eczar, Mukta} from 'next/font/google';
import {routing} from '@/i18n/routing';
import {contentSecurityPolicy} from '@/lib/security';
import {SiteHeader} from '@/components/SiteHeader';
import {SiteFooter} from '@/components/SiteFooter';
import '../globals.css';

/*
 * The two faces, matching the website exactly.
 *
 * Eczar for headings, settled in the website repository: it was drawn
 * Devanagari-first, so an English heading and a Hindi or Marathi one are the
 * same voice rather than two fonts taking turns. Mukta for everything read in
 * quantity. Both cover Latin and Devanagari, because a patient switching
 * language mid-sentence must not also switch typeface.
 */
/*
 * One family covers Latin and Devanagari, so Hindi and Marathi share the Latin
 * metrics. Each subset carries its own unicode-range, so the browser fetches a
 * file only when the page actually contains characters it covers.
 *
 * `preload: false` is load-bearing, and it is the same fix the website made in
 * its W12. next/font preloads every subset it is given, and a
 * <link rel="preload"> is fetched whether or not one glyph from it is ever
 * drawn: preload runs before the browser knows what is on the page, so it
 * overrides the unicode-range gating that would otherwise skip the file. With
 * two scripts that means every English reader downloads the Devanagari faces
 * too, at high priority, competing with the text they are waiting for.
 *
 * The patients this app is for are on mid-range Android phones on mobile data,
 * where that is somebody's money.
 *
 * Without the preload, unicode-range does its job: an English page fetches the
 * Latin files and never asks for Devanagari. The cost is that fonts are found
 * after the stylesheet rather than alongside it, which `display: swap` already
 * covers — the text is readable in the fallback face throughout, and the
 * fallback is metric-adjusted, so the swap does not move the page.
 *
 * The weight lists below are deliberately left as they are. With preload off a
 * weight that is never used is never fetched, so trimming them would buy
 * nothing and risk removing one that some future page needs.
 */
const mukta = Mukta({
  subsets: ['latin', 'devanagari'],
  weight: ['400', '500', '600', '700'],
  /*
     The name matters. globals.css builds both --font-sans and --font-display
     out of var(--font-mukta), and a var() that names an undefined property
     with no fallback makes the whole declaration invalid — so getting this
     name wrong silently removes BOTH faces, with no build error and no
     warning. It must match what the website's layout declares.
  */
  variable: '--font-mukta',
  display: 'swap',
  preload: false
});

const eczar = Eczar({
  subsets: ['latin', 'devanagari'],
  weight: ['600', '700'],
  variable: '--font-display-face',
  display: 'swap',
  preload: false
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

export async function generateMetadata({
  params
}: {
  params: Promise<{locale: string}>;
}): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: 'Meta'});
  return {
    title: `${t('appName')} — ${t('tagline')}`,
    description: t('tagline'),
    // Nothing here is worth finding in a search engine yet, and a half-built
    // app appearing above the website would send patients to the wrong place.
    robots: {index: false, follow: false}
  };
}

export default async function LocaleLayout({
  children,
  params
}: {
  children: ReactNode;
  params: Promise<{locale: string}>;
}) {
  const {locale} = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const t = await getTranslations({locale, namespace: 'Nav'});

  return (
    <html lang={locale} className={`${mukta.variable} ${eczar.variable}`}>
      <head>
        <meta httpEquiv="Content-Security-Policy" content={contentSecurityPolicy} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <NextIntlClientProvider>
          {/* First in the DOM so it is the first thing a keyboard reaches. */}
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-3 focus:text-on-primary"
          >
            {t('skipToContent')}
          </a>
          <SiteHeader />
          <main id="main" className="flex-1">
            {children}
          </main>
          <SiteFooter />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
