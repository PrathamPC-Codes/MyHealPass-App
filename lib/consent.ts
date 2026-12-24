/*
 * Consent, enforced by the compiler rather than by remembering.
 *
 * The dangerous moment in this product is the one where a patient's report
 * leaves their browser. Today it cannot: nothing is sent anywhere, and a
 * browser-driven check holds that in place. But the explanation feature exists
 * to send it, and the usual way consent fails is not malice. It is a function
 * added later that takes a string, and a consent screen that sits beside it
 * rather than in front of it.
 *
 * So consent here is a VALUE that cannot be made up. The symbol below is
 * unique and not exported, so no code outside this file can construct a
 * Consent, cast to one, or write an object literal that satisfies it. Any
 * function that sends report text takes a SendableReport, and the only way to
 * obtain one is to have gone through the patient's explicit action.
 *
 * What this does and does not stop. It stops the accident: a function written
 * later that takes report text, with the consent screen beside it rather than
 * in front of it. It does not stop a deliberate `as unknown as Consent`, which
 * TypeScript permits anywhere — so scripts/check-consent.mjs asserts both that
 * forging a Consent fails to compile AND that no such cast exists outside this
 * file. The first catches carelessness; the second makes the deliberate act
 * visible. Claiming more than that would be dishonest.
 */

declare const consentGiven: unique symbol;

/** Proof that a patient was shown what would happen and chose to go on. */
export type Consent = {
  readonly [consentGiven]: true;
  /** When it was given, for the record shown back to the patient. */
  readonly at: string;
  /** Exactly which wording was agreed to, so a later change is visible. */
  readonly wording: string;
};

/** A report that may be sent, because consent came with it. */
export type SendableReport = {
  readonly text: string;
  readonly consent: Consent;
};

/*
 * Called only from the consent step, in response to a patient's own action.
 * `wording` is the text they actually read: it is kept with the consent so
 * that what was agreed to is recorded, not merely that something was.
 */
export function giveConsent(wording: string): Consent {
  return {at: new Date().toISOString(), wording} as unknown as Consent;
}

/*
 * The single door a report goes through on its way out of the browser. Nothing
 * else should ever be handed report text. When the explanation is built, it
 * takes a SendableReport and not a string, and this comment stops being a
 * promise and starts being a signature.
 */
export function prepareToSend(text: string, consent: Consent): SendableReport {
  return {text, consent};
}
