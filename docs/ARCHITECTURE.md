# MyHealPass App — architecture

This file records what the app is, how it is built, and **why each decision was
made**. The reasoning matters more than the choices: a later reader who knows
only the choices will undo them.

Every claim in section 2 comes from a source listed in section 11. Where the
evidence was weak, it says so.

---

## 1. What the app is

A patient somewhere outside India is holding a medical report they cannot
read. It is in English, full of abbreviations and reference ranges, and it
concerns them or someone they love. They are deciding whether to spend money
they may not have on travelling to another country for treatment.

The app does three things:

1. Explains that report to them, in English, Hindi or Marathi.
2. Lets them ask about it.
3. Lets them speak to an Indian specialist before they travel.

It is a web app, used in a browser, on a phone, often on a slow connection.

### What it is not

It is not a hospital directory, a quote engine or a booking marketplace. Every
established platform in this field is one of those — they compete on logistics
and price. This app competes on **comprehension**, which none of them offers.
Building a directory would mean entering their business with none of their
advantages. See section 10.

---

## 2. The four findings this design is built around

### 2.1 The free database has no backups

The free Supabase tier gives 500 MB, pauses a project after about a week of
inactivity, and takes **no backups at all**.

For anything holding medical reports that is disqualifying: it is data that can
be lost outright, and losing it sits badly against the "reasonable security
safeguards" duty in the DPDP Rules, where the top penalty is ₹250 crore. The
weekly pause is its own problem — a pre-launch app with light traffic would
sleep constantly and a patient returning after eight days would find nothing.

### 2.2 Models get medical text wrong about one and a half times in a hundred

A peer-reviewed framework study in *npj Digital Medicine* measured a **1.47%
hallucination rate and a 3.45% omission rate** across 18 configurations on
medical summarisation.

At that rate, out of every hundred patients, one or two receive an explanation
containing something their report does not say.

The shape of the errors matters more than the rate. Evaluations of
patient-facing summaries found the failures are mostly **subtle distortions and
over-interpretations, not obvious inventions** — in one case a patient's
recorded weight was misstated. An invented sentence gets noticed. A number that
is slightly wrong does not. One paper notes directly that distorted laboratory
values carry serious safety consequences.

No published study measures plain-language explanation of laboratory values,
which is exactly what this app does. **There is no safety baseline to inherit.**

### 2.3 Software with a medical purpose is regulated

CDSCO finalised its guidance on medical device software on 21 July 2026
(CDSCO/MD/GD/MDSW/01/2026), under the Medical Devices Rules 2017. Scope is
decided by **function**: software serving a medical purpose is covered, and
AI-based software carries extra duties around training data, bias and
explainability.

The dividing line is between **interpreting a patient's condition** and
**explaining what words mean**. "Your haemoglobin is low, which suggests
anaemia" leans towards a medical purpose. "Haemoglobin carries oxygen; your
report shows 9.2 and the range printed on it is 12–15" does not.

This is why section 5 is written the way it is. The product's promise that it
offers "understanding only, not a diagnosis" has to be **enforced by the
software**, not stated in a footnote.

### 2.4 Anonymous teleconsultation is not allowed

India's Telemedicine Practice Guidelines require that patient and practitioner
know each other's identity, that consent is recorded in the patient's record,
and that the practitioner is registered. They do not cover practitioners
working outside India, and a patient abroad brings their own country's rules.

This is a product requirement, not a legal footnote: it decides what the signup
screen asks for, and it is why A7 cannot be a one-click booking.

---

## 3. The decision that answers all four: nothing is stored

**A medical report is never written to a server. Neither is its explanation.**

A report is uploaded, read in memory, explained, returned to the patient, and
dropped when the request ends. The database holds accounts, consent records and
bookings. **It holds no health data at all.**

What this buys:

| Problem | Why it stops being a problem |
|---|---|
| No backups on the free tier | There is no health data to back up |
| A breach exposing reports | A breach cannot leak what was never kept |
| "Delete my report at any time" | True by construction, not by a delete button |
| DPDP exposure | Almost no sensitive personal data is processed at rest |
| Storage cost and quota | Nothing to store |

This is privacy built into the shape of the system rather than promised in a
policy page. It is also the one claim no competitor in this field can make.

**The cost, stated plainly.** A patient cannot sign in next month and reread an
old explanation. They download it instead, as a file on their own device, at
the moment it is made. If saving is ever added it must be an explicit choice,
off by default, and it turns the app into something that holds medical records
— with every obligation in 2.1 and 2.3 arriving at once.

### What the database does hold

| Table | Holds | Why it is not health data |
|---|---|---|
| `accounts` | email, language, created date | Identity, not condition |
| `consents` | which consent, when, what text was shown | A record that consent happened |
| `bookings` | who, which specialist, when, meeting link | An appointment, not a diagnosis |
| `audit` | who did what, when | Required to show deletion really happened |

No table has a column for a report, a finding, a value, or a summary. If a
future change adds one, this architecture has been abandoned and sections 2.1
and 2.3 apply again in full.

---

## 4. Shape of the system

```
Browser  ──1── Next.js server  ──2── model provider (paid tier)
   │                  │
   │                  └──3── Supabase: accounts, consents, bookings
   └──4── the explanation, shown and downloadable. Never sent back to us.
```

1. The file never leaves the request. Text is extracted server-side because
   browsers vary too much to rely on; the bytes are held in memory only.
2. Paid tier only. Section 6.
3. No health data crosses this line.
4. The patient keeps the only lasting copy.

### Frontend

Next.js App Router with TypeScript, the same framework as the website, so one
person can work on both and the two look like one product. Statically exported,
like the website: see the hosting section below for why the server this was
once going to need is deferred to the milestone that actually needs it.

Tailwind v4 reading `brand/tokens.json`, copied unchanged from the website.
Shared tokens are what make the app feel like the same company rather than a
different one with a similar logo.

next-intl with `en`, `hi`, `mr`, the same three catalogues and the same key
parity check as the website, so a missing translation fails the build instead
of showing a broken string to a patient.

### A constraint that comes with the address

The app is served from `prathampc-codes.github.io/MyHealPass-App/`. The part
before the first slash is the **origin**, and the browser's security boundary is
the origin, not the path. Every site published from this account shares it.

This was measured, not assumed: a token stored by the app at its own path was
read back, unchanged, by a page of the website. They are one origin to the
browser, so they are one storage area.

What follows for accounts:

1. **A signed-in patient's session is readable by any page on that origin.**
   Today that means the marketing website, which is static, takes no input and
   carries few dependencies — a small risk, not a theoretical one, since a
   compromised dependency there would be enough.

2. **No other site may be published to Pages from this account.** Not a tool,
   not an experiment, not a demo. Each one would be able to read patients'
   sessions. This is a standing rule, not a preference.

3. **Path scoping is not a defence.** Cookies accept a path, but any page on the
   origin can set and read cookies at any path, so it isolates nothing from an
   attacker. There is no way to partition one origin.

4. **A session kept only in memory** would avoid the exposure, at the cost of
   signing the patient out on every page load. It is not worth it yet and the
   option is recorded rather than taken.

The clean fix is a separate origin, which means a domain. That was considered
and declined for now with these costs understood; see
`docs/OPEN_QUESTIONS.md` question 8.

### The database, and how it is proved

One table so far: `profiles`, holding an account id, a chosen name and a
language. No health information of any kind, by the rule in section 3. If it
leaked whole it would be an embarrassment, not a medical disclosure.

Row-level security is the only thing standing between one patient and another's
record, so it is not taken on trust. `supabase/tests/rls.sql` attacks the
policies as a signed-in patient: reading another's row, modifying it, deleting
it, moving one's own row onto another account, creating a row owned by somebody
else, and reading anything at all while signed out. Each must be refused.

These run against a real PostgreSQL, in CI, on every push — not against a mock,
because a mock would only prove the mock agrees with itself. The migrations run
unmodified; a small stand-in supplies the two things Supabase would otherwise
provide, `auth.users` and `auth.uid()`, the latter copied from Supabase's own
definition rather than paraphrased.

The suite was verified by breaking the schema on purpose — disabling row-level
security, and making the read policy permissive — and confirming it failed both
times before being restored. A security test that has never failed proves
nothing.

### Backend

No API service of this project's own, at any point. Accounts, consents and
bookings are handled by the backend provider directly from the browser, and the
one call that must keep a secret — the model call in section 5 — runs as a
function belonging to that same provider.

A second deployment would be a second thing to secure, pay for and keep awake,
and nothing here needs one.

Supabase for accounts, database and sessions — its free tier is genuinely free
and needs no card, and the pause and backup problems in 2.1 stop mattering once
no health data is stored. A paused project costs a patient a slow first load,
not their records.

### Hosting

GitHub Pages, exactly like the website, built and published by GitHub Actions.

A server was planned here, because section 5 needs one: the model's key cannot
reach the browser. That is still true and still coming. But milestones A1 to A4
need no server at all — accounts are handled by the backend directly from the
browser — so the server is deferred to the milestone that genuinely needs it,
rather than carried early as a second host and a second account.

When A5 arrives, the one call that needs a secret runs as a function belonging
to the same backend that already holds the accounts. There is no second host at
any point.

What a static host cannot do is redirect. The website links to
`{APP_URL}/signup?lang=en` (section 6 of the brief), and every page of this app
lives under a language prefix, so those four addresses have no page of their
own. Five files in `public/` do that work: a script that honours `?lang`, a
meta refresh behind it for a visitor with JavaScript off, and a list of plain
links behind that. `npm run check:built` reads the built output and fails if
any of those addresses, or any link inside them, stops resolving.

The cost of this choice is the address. A project site is served from
`https://user.github.io/MyHealPass-App/`, which is free and works, but is not
an address a patient will readily trust with a medical report. A domain of
one's own is the fix, and it needs a card.

---

### Refusing a script this app did not ship

Every page carries a Content Security Policy in a meta element, because GitHub
Pages serves no headers of its own.

This matters more here than for most sites, for a reason recorded above: the
app and the website share one origin, and browser storage is scoped to an
origin and not a path. That was measured — a value written on the app's path
was read back from the website's. So any script that ever runs on this origin
can reach everything either site has stored. A policy that will not run a
script this app did not ship is the cheapest defence against that, and the only
one that does not depend on anyone remembering to be careful.

**Why hashes, and not the two easier answers.** A strict policy was tried first
and measured: every page loaded without error, and the paste box was dead.
Next.js hydrates through inline scripts, so refusing inline scripts refuses the
app. The usual remedy is `'unsafe-inline'`, which permits *any* inline script,
including one an attacker injects — the exact thing the policy exists to
refuse, so it would be decoration. The other remedy is a nonce, which needs a
server to mint one per request; this app is static files on a host that runs no
code of ours, so there is no such moment.

That leaves hashes. `scripts/seal-csp.mjs` runs after every build, hashes each
inline script the build produced, and names those hashes in that page's policy.
A script the build did not produce matches no hash and does not run. It is
wired into `check:built`, which runs before the upload in both workflows, so
what ships is what was sealed.

Proved rather than assumed: an inline script that reads everything in storage
was injected into the live page and refused, leaving its variable undefined; an
external script from another domain was refused too.

**What it cannot do.** Three directives are ignored when a policy arrives in a
meta element, by specification: `frame-ancestors`, `report-uri` and `sandbox`.
So this cannot stop the app being framed by another site, and nothing on this
host can, because there are no headers to set. That is a real limit of the
address and is recorded rather than papered over. It is one more entry on the
list of what the address costs.

One directive is worth watching as the product grows. `connect-src 'self'`
means the app talks to nowhere but its own origin. When the explanation is
built, the model provider's host is added there and nowhere else, which makes
that single line the complete list of everywhere a patient's report could
travel. It should never hold more than one host.

### The standard the explanation has to meet

Reviewed and approved by Prathamesh Chavan, pharmacist, on 2026-12-25: the example
explanations at `/[locale]/reports/example/`, in all three languages, and the
line they draw.

That line is the useful part of the approval, because it is what the model will
be held to. Each explanation does exactly two things:

- says what the test measures, in words a patient who has never seen the term
  before can follow;
- says where the number sits against the range printed beside it on their own
  report.

And it does none of these:

- names a condition, however obvious the condition seems;
- suggests a cause;
- recommends an action, including seeing a doctor sooner;
- says whether a result is good or bad, serious or mild.

The conservative reading was chosen deliberately and argued against: a patient
who learns a value is below range and nothing more may be frightened without
being informed. It was kept because the alternative — one more sentence of
interpretation — is the first step on a path that ends in a diagnosis, which
rule 3 of the brief forbids and which no amount of care makes safe in software.

**What this approval is not.** Rule 4 of the brief requires that a pharmacist
read real model output against real reports before anything a model writes
reaches a patient. These explanations are written by hand, so they are not that
sign-off and do not stand in for it. What they are is the specification the
model's output will be measured against when that sign-off happens.

### Consent, enforced by the compiler

The dangerous moment in this product is the one where a patient's report leaves
their browser. Today it cannot, and a browser-driven check holds that in place
by pasting a report and asserting that nothing was sent and nothing stored.

But the explanation feature exists in order to send it, and consent does not
usually fail through malice. It fails through a function written later that
takes a string, with the consent screen beside it rather than in front of it.

So consent here is a value that cannot be made up. `lib/consent.ts` keys the
type to a unique symbol that is not exported, so no code elsewhere can
construct a `Consent` or write a literal that satisfies it. Anything that sends
report text takes a `SendableReport`, and there is one way to obtain one.

`scripts/check-consent.mjs` asserts that three attempts to forge a `Consent`
fail to compile, and that no file outside `lib/consent.ts` casts its way to
one. The first catches carelessness. The second is needed because TypeScript
permits `as unknown as Consent` anywhere, so the type alone cannot stop someone
who means it — it can only make the act visible. Claiming more than that would
be dishonest.

## 5. How an explanation is produced

This section is a specification, not a suggestion. It is the answer to 2.2 and
2.3 together.

**The model is never asked to summarise.** It is asked to find terms in the
report and explain what each one means. The output is a list of pairs:

> **Your report says:** `Haemoglobin 9.2 g/dL (ref 12.0–15.0)`
> **What that means:** Haemoglobin is the protein in blood that carries oxygen.
> Your report shows 9.2, and the range printed on your report is 12.0 to 15.0.

Rules the implementation must enforce:

1. **Every explanation is anchored.** The quoted text must appear verbatim in
   the uploaded report. An explanation whose quote cannot be found in the
   source is dropped before the patient sees it. This is a check in code, not
   an instruction to the model.
2. **Numbers are never restated from memory.** Values and ranges are taken from
   the report text, not from what the model produced. This removes the exact
   failure in 2.2 — a value that is subtly wrong.
3. **No statement about the patient.** No cause, no diagnosis, no prognosis, no
   treatment, no reassurance, no alarm. The sentence explains a word; the
   report supplies the number; the patient draws their own conclusion with a
   doctor.
4. **Unknown terms are listed, not guessed.** A term the model cannot explain
   is shown as "not explained" with a suggestion to ask the specialist. Silence
   is safer than invention.
5. **The patient can always see the original.** The report text stays on screen
   beside the explanation for as long as the session lasts.

Rule 1 and rule 2 are what make this safe. Together they mean a hallucination
produces a *missing* explanation rather than a *wrong* one — the failure mode
is turned from dangerous into merely disappointing.

**Nothing from this reaches a patient until a pharmacist has read real output
against real reports.** There is no published baseline to lean on; the review
is the baseline.

---

## 6. The model provider

A paid tier is required and this is not negotiable.

Free tiers of the major providers state that prompts may be used to improve the
product, that human reviewers may read them, that sensitive or personal data
should not be submitted, and in some cases that the free tier may not serve
users in the EEA, Switzerland or the UK. Each of those alone rules it out here:
the product promises reports are not shared without permission, and the patients
are international by definition.

The actual cost is small — a report is a few thousand tokens, so a few hundred
rupees a month at early-access volume. The obstacle is the card, not the money.

**If no card is available**, the honest alternative is to ship A1 to A4 and A7
and write the explanations by hand at first. That costs nothing, is a real
approach rather than a compromise, and it shows what patients actually ask
before any of it is automated. It requires changing the product facts, because
they currently promise an automatic explanation.

---

## 7. What the patient sees

The interface has one job: a frightened person on a phone has to get from "I
cannot read this" to "now I understand it" without being asked to think about
software.

**Signing up asks for as little as possible.** Email, password, language. Not a
name, not a date of birth, not a phone number — none of it is needed to explain
a report, and every field is something that can later leak. Identity
verification is asked for at booking, where the rules in 2.4 require it, and
not before.

**The three steps are the three screens.** Upload, read, book. The website
already promises those three steps in that order; the app must not add a fourth.

**The explanation is the whole screen.** Report on one side, explanation on the
other, scrolling together on a desktop and stacked on a phone. No dashboard, no
cards, no tiles. The patient came for one thing.

**The limits are part of the page, not a footnote.** That the explanation is for
understanding and not a diagnosis sits with the explanation itself, in the same
type size, where it cannot be scrolled past. Not a grey line at the bottom. Not
a dialog to dismiss.

**Waiting is explained.** Reading a report takes seconds and the patient is
anxious. The screen says what is happening in words, not a spinner.

**Failure says what to do.** A scanned photograph cannot be read in this phase.
That message must say so plainly and say what would work — not "unsupported
file type".

**Every screen works at 320 px, in three languages, meets AA contrast, and has
44 px controls.** Devanagari is never split into single characters by any
animation.

---

## 8. What is checked automatically

An earlier version of this section described two checks in the present tense
that had not been written. That is worse than saying nothing, because it
retires a worry without earning it. So this list separates what runs today from
what does not exist yet, and every entry below was proved able to fail by
breaking it on purpose before it was trusted.

**On the source, every push — `npm run check`**

- Lint and types.
- The three translation catalogues hold the same keys, and nothing is still in
  English except a short list of strings that are the same in every language on
  purpose, each with its reason.
- 31 text pairs meet AA contrast, and 5 non-text pairs are measured.
- Every colour utility names a colour that exists. Tailwind emits nothing for a
  name it does not know, so a typo silently inherits whatever it was given;
  this has caught that twice.
- Nine tests on reading pasted report text, including the letterhead that two
  earlier versions of that logic read as a complete report.
- Consent cannot be forged by hand, and nothing casts its way around it.
- Every link and button has a target a thumb can hit. Measured at 390px on the
  live site: every link added in one afternoon was under 44px tall, and one was
  worse than new — the link to the website already carried `min-h-11` and lost
  it when it was moved into a list, so a correct target was broken by a change
  that had nothing to do with it. Inline links in a sentence are exempt from
  target size and there are none here yet; when the first arrives the check
  will say so, and the exemption gets made deliberately.
- Every page leads somewhere else in the app. Measured before this existed: 12
  of 18 live pages had no link inside `<main>` to anywhere else — all three
  home pages and every "not open yet" placeholder — while two pages worked
  perfectly well behind them and a visitor was never told. Every other check
  passed, because none of them asks the only question someone who has just
  arrived has: from here, where can I go? Only links inside `<main>` count; the
  header and footer carry a logo and a language switcher on every page, and
  counting those would call every page connected and prove nothing.
- Every page's structure holds up for someone who cannot see it: one main, one
  h1, headings that do not skip a level, the declared language matching the
  page, every form control announced as something, every aria reference
  pointing at an element that exists. The website has had this since W11; the
  app, which is the half with a form in it, had nothing. Proved by breaking it
  seven ways — and the first version passed a textarea whose label had been
  renamed to `data-for`, because `\bfor=` matches inside `data-for=`. That was
  the one fault the check existed to catch, and reading the code would not have
  found it.
- Nothing in an explanation survives that is not in the patient's own report.
  Thirteen cases, including the two that a naive version lets through: an
  honest quote with an invented number written beside it, and a bare term with
  a clinical judgement attached. An earlier note in this document said this
  check could not exist until the explanation did. That was wrong — the
  anchoring is string work and needs no model — and it is written here because
  the claim sat in this file for a day and nobody would otherwise know it had
  been a mistake.
- Every column in the schema is one this product decided to hold. This is an
  allowlist, naming each column and what it is for, and not a list of forbidden
  words — the dangerous column is never called "diagnosis", it is called
  "notes", or "content", or "data". A column nobody wrote down does not get to
  exist. A second pass runs over the allowlist itself, because the list records
  that a decision was made and not that it was a good one. Tested five ways,
  including the realistic one: a column called `notes` is refused.

**On the built output, before it ships — `npm run check:built`**

- The hash of every inline script is written into that page's security policy,
  and the build fails if any page carries no policy to seal. Pages Next.js
  writes for itself are named as explicit exceptions, so a new page without one
  still fails.
- Every address the website links to resolves, followed as a browser would
  rather than checked as a file. The first version of this check passed green
  while all four addresses returned 404.
- Nothing shaped like a secret is in the build. A token whose role is anything
  but `anon` is caught by decoding it, because a dangerous one is
  indistinguishable from a safe one by eye.
- No page preloads a font, and no page's scripts exceed 170 KB gzipped. The
  preload rule is the one that matters: the 425 KB incident was caused by
  next/font preloading every weight of every subset, and a byte budget would
  not have caught it because Devanagari faces are legitimately larger than
  Latin ones. Script weight is measured from the files each page references,
  excluding the noModule fallback no modern browser downloads — counting it put
  the first version of this check 38 KB above what a browser actually pulls,
  which reads as the app being heavy rather than the measurement being wrong.

**Against a real database, every push — `npm run check:policies`**

Eight attacks on the row-level security policies, run against PostgreSQL in CI.
It reports a setup failure differently from a security failure, because a setup
error dressed as a security failure sends the next person hunting a bug that is
not there.

**By hand, before any change to how report text is handled — `npm run check:no-network`**

Drives a browser, pastes a report, and asserts that nothing was sent, nothing
stored and no cookie set, in all three languages. Not in `check:built` yet
because it needs a browser, which is a dependency decision not yet taken. A
promise this specific deserves a gate, not a habit.

**Run by hand, against the site that is actually served**

`npm run audit:live` loads all 18 live pages in a real browser at phone width
and checks what a patient would get: the status, one `<h1>`, a way onward, no
script errors, nothing the policy refused, no sideways scrolling, and targets a
thumb can hit. Everything else in this repository runs *before* the deploy, so
none of it can see a wrong Pages setting, a stale build, or a `BASE_PATH` that
was right locally and missing in CI.

It needs a browser, which is deliberately not a dependency of this project, so
it is not in CI.

Two standards are kept apart in it. Falling short of **WCAG 2.2 AA** — 24px,
with that standard's own spacing exception, measured rather than argued about —
fails the audit. Falling short of this project's **44px** convention while
meeting AA is reported and does not fail: a table of laboratory results cannot
have 44px rows and still look like the paper a patient is holding. The 44px
house rule is enforced by `check:taps` on the source, which is where a
convention belongs.

**Not written yet, and named here so the gap is visible**

- **The explanation against a real model.** The anchoring rules above are
  proved against written-out cases. What no test can yet say is how often a
  real model trips them, which is the number that decides whether the rules are
  right. In particular, the quote is matched case-sensitively, and whether that
  is too strict is a question for measurement and not for an opinion.

---

## 9. What is deliberately not built

| Not built | Why |
|---|---|
| Questions about the report (A6) | Free-form questions are where a model most readily says something the report does not contain. The explanation is the product; this follows once it is proven |
| Storing reports or summaries | Section 3 |
| Hospital listings, quotes, price comparison | Phase 2 in the product roadmap, and the competitor's game — see section 10 |
| ABDM / ABHA integration | Not required for private health apps, and international patients have no ABHA identifier. Revisit only if the product goes domestic |
| A mobile app | Phase 3. A browser works on every phone today |
| Reading scans, photographs or DICOM | Phase 1 is written reports. Saying so plainly is better than failing quietly |

---

## 10. What the established platforms do, and why this differs

Primary sources on the largest platforms show one consistent model: the patient
pays nothing, the hospital pays a commission per patient, and a **human
coordinator** reads the patient's documents and matches them to a clinic. The
rest is logistics — visa paperwork, travel, accommodation, follow-up. One
platform charges a booking fee deducted from the treatment price; otherwise
they are the same shape.

Their product is logistics and price. **None of them explains the patient's
report to them.**

That gap is this app's entire reason to exist, and it sets the strategy: build
the explanation properly before building anything a competitor already has.
A directory or a quote engine would mean competing on their terms with none of
their hospital relationships.

One fact worth recording because it affects the later roadmap: since 30 August
2019 foreigners may receive any treatment in India except organ transplants
without a medical visa. A visa tracker may be worth less than it appears.

---

## 11. Sources

Findings above are drawn from these. Where a source was a vendor blog or an SEO
listicle rather than a primary document, it is marked, and the claim is treated
as unconfirmed.

**Primary or peer-reviewed**

- Telemedicine Practice Guidelines, Board of Governors in supersession of the
  Medical Council of India — https://nmcn.in/public/assets/pdf/Telemedicine%20Practice%20Guidelines.pdf
- DPDP Rules 2025, Press Information Bureau —
  https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc20251117695301.pdf
- "A framework to assess clinical safety and hallucination rates of LLMs for
  medical text summarisation", *npj Digital Medicine* —
  https://www.nature.com/articles/s41746-025-01670-7
- "Hallucinations and Key Information Extraction in Medical Texts" (preprint) —
  https://arxiv.org/pdf/2504.19061
- "Evaluating AI Generated Summaries for Cancer Patients" (preprint) —
  https://arxiv.org/pdf/2608.26154
- "Adversarial Evaluation of Large Language Models for Patient-Friendly
  Radiology Report Summarization" (preprint) — https://arxiv.org/pdf/2611.10277

**Company statements**

- Bookimed, partnership terms — https://us-uk.bookimed.com/doc/partnership/
- Bookimed, about — https://us-uk.bookimed.com/about/

**Secondary, treated as unconfirmed**

- CDSCO software guidance, law-firm summary —
  https://natlawreview.com/article/code-compliance-decoding-indias-medical-device-software-guidance
- CDSCO final guidance, trade press —
  https://medicalbuyer.co.in/cdsco-issues-final-guidance-on-regulating-medical-device-software/
- ABDM integration requirements, vendor —
  https://qualysec.com/abdm-integration-checklist/
- Supabase free tier limits, vendor — https://expresstech.io/supabase-free-tier/
- Medical tourism in India, encyclopaedia —
  https://en.wikipedia.org/wiki/Medical_tourism_in_India

The CDSCO classification of this specific product needs regulatory counsel
before A5 reaches a patient. This document is designed to stay well clear of
the line; it does not certify that it does.
