'use client';

import {useMemo, useState} from 'react';
import {useTranslations} from 'next-intl';
import {readReportText} from '@/lib/reportText';

/*
 * Where a patient pastes the text of their report.
 *
 * What this page is for, in this milestone: telling a patient whether their
 * report can be read at all. That is a real answer and worth giving on its
 * own, because the common failure is invisible — a report whose results are a
 * picture copies as a letterhead and nothing else, and every naive reader
 * calls that a success.
 *
 * There is no button to explain the report, because the explanation is not
 * built. A button that did nothing would read as broken software, and this
 * product asks people to trust it with a medical report.
 *
 * Nothing here leaves the browser. There is no fetch, no storage, no form
 * action. The text lives in React state and is gone when the tab closes. That
 * is a promise the code keeps rather than a sentence on a page, and
 * scripts/check-no-network.mjs holds it in place.
 */
export function PasteReport() {
  const t = useTranslations('Report');
  const [text, setText] = useState('');
  const read = useMemo(() => readReportText(text), [text]);

  /*
   * The count is passed twice on purpose. `count` is a number, because the
   * plural rule needs one; `shown` is the same value as a string, because that
   * is what gets printed.
   *
   * ICU prints a number in the locale's own numbering system, and CLDR gives
   * Marathi the Devanagari one — so this read "४ निकाल सापडले" while the report
   * the patient is being asked to compare it against reads "4". Devanagari
   * numerals are standard in formal Marathi print, but where Marathi sits
   * beside a data table or in an interface, Western digits are the better
   * match, and a lab report is exactly that. The words stay Marathi; only the
   * digit follows the report.
   */

  // Mint is only for the moment something becomes clear. Everything else
  // stays in ink, so a cautious message does not read as an error.
  const tone =
    read.kind === 'readable'
      ? 'border-accent-300 bg-accent-50 text-accent-900'
      : read.kind === 'empty'
        ? 'border-border bg-paper-tint text-fg-muted'
        : 'border-paper-line bg-paper-tint text-fg';

  return (
    <div className="mt-10">
      <label
        htmlFor="report-text"
        className="font-display text-lg font-semibold tracking-tight"
      >
        {t('label')}
      </label>
      <p className="mt-1 max-w-prose text-sm text-fg-muted">{t('labelHelp')}</p>

      <textarea
        id="report-text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={12}
        spellCheck={false}
        // A report is not prose: stop the browser correcting a patient's values.
        autoCorrect="off"
        autoCapitalize="off"
        placeholder={t('placeholder')}
        className="mt-4 w-full rounded-md border border-border bg-neutral-0 p-4 font-mono text-sm leading-relaxed text-fg placeholder:text-fg-muted focus:border-primary focus:outline-2 focus:outline-offset-2 focus:outline-primary"
      />

      {/* Announced to a screen reader as it changes, politely, so a patient
          typing is not interrupted mid-word. */}
      <div
        aria-live="polite"
        className={`mt-4 rounded-md border px-4 py-3 text-sm leading-relaxed ${tone}`}
      >
        {read.kind === 'empty' ? (
          <p>{t('empty')}</p>
        ) : read.kind === 'noResults' ? (
          <>
            <p className="font-semibold">{t('noResultsTitle')}</p>
            <p className="mt-1">{t('noResultsBody')}</p>
          </>
        ) : read.kind === 'fewResults' ? (
          <>
            <p className="font-semibold">
              {t('fewTitle', {count: read.found, shown: String(read.found)})}
            </p>
            <p className="mt-1">{t('fewBody')}</p>
          </>
        ) : (
          <>
            <p className="font-semibold">
              {t('readableTitle', {count: read.found, shown: String(read.found)})}
            </p>
            <p className="mt-1">{t('readableBody')}</p>
          </>
        )}
      </div>

      {text ? (
        <button
          type="button"
          onClick={() => setText('')}
          className="mt-4 inline-flex min-h-11 items-center font-semibold text-primary underline-offset-4 hover:underline"
        >
          {t('clear')}
        </button>
      ) : null}

      {/* What happens to the report, said before anything happens to it.
          Consent is not a box at the end; it is knowing first. The wording is
          in the present tense because every line of it is true now and stays
          true — only the last line changes when the explanation opens. */}
      <section className="mt-10 border-t border-border pt-6">
        <h2 className="font-display text-lg font-semibold tracking-tight">
          {t('promiseTitle')}
        </h2>
        <p className="mt-2 max-w-prose text-fg-muted">{t('promiseNow')}</p>
        <ul className="mt-4 max-w-prose space-y-2 text-fg-muted">
          <li className="border-l-2 border-paper-line pl-4">{t('promiseNotKept')}</li>
          <li className="border-l-2 border-paper-line pl-4">{t('promiseNotShared')}</li>
          <li className="border-l-2 border-paper-line pl-4">{t('promiseNotAdvice')}</li>
        </ul>
        <p className="mt-4 max-w-prose text-sm text-fg-muted">{t('promiseSoon')}</p>
      </section>
    </div>
  );
}
