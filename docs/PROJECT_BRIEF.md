# MyHealPass App — project brief

Read this file and `docs/ARCHITECTURE.md` in full at the start of every session,
before writing anything. This file governs the app repository. The website
repository has its own brief; section 7 of that file and section 6 of this one
are the same contract and must stay identical.

---

## 1. How we work

- **Never write or change code before the plan is approved.** Several milestones
  may be approved at once; that approval covers those milestones only.
- Every step follows the same shape:
  1. Plan.
  2. Technical explanation, then a simple explanation in plain language.
  3. Risks and choices, each with a recommendation.
  4. Stop and wait for approval.
  5. Build only the approved step.
  6. Report: what was built, how to see it, what was checked, what still needs
     doing by hand.
- Small steps. Ask before installing packages, creating cloud resources,
  deleting files, or anything that cannot be undone.
- If something is unclear, ask. **Never guess product facts.**
- No secrets in git. Use `.env` (ignored), `.env.example`, and repository
  secrets.
- This development environment may be temporary. Say at the end of each session
  that unpushed work will be lost.

## 2. Git rules

- Commit only after approval. Short, simple commit names, for example
  "Add account pages".
- **Never push unless told to push.** When pushing, first show what will be
  pushed.
- **No tool or assistant attribution anywhere in this repository**: not in
  files, commit messages, ignore files, pull requests or comments. No
  co-author trailers. No session links. Author and committer are always
  `PrathamPC-Codes <PrathamPC-Codes@users.noreply.github.com>`. Scan the staged
  diff and the commit message before every commit.
- One `main` branch. Never force-push or rewrite pushed history.

## 3. Product facts

`docs/PRODUCT_FACTS.md` in the **website** repository is the single source of
product facts for both repositories. Do not restate a fact here, and do not
invent one. If a fact is needed and is not there, stop and ask for it.

Facts that are currently missing and block work are listed in
`docs/OPEN_QUESTIONS.md`.

## 4. The rules this app must not break

These come from the research recorded in `docs/ARCHITECTURE.md`. They are not
style preferences. Breaking one is a defect, not a trade-off.

1. **The app never stores a medical report or its explanation on a server.**
   Reports are held for the length of one request and then dropped. The
   database holds accounts, consent records and bookings only. See
   `ARCHITECTURE.md` section 3.
2. **The explanation quotes the report before it explains it.** Every statement
   shown to a patient is anchored to text that is actually in their report.
   The model never writes free prose about a patient's health. See section 5.
3. **The app explains terminology; it does not interpret a condition.** No
   statement may suggest a diagnosis, a cause, a prognosis or a treatment.
4. **Nothing reaches a patient from a model that has not been reviewed**, until
   a pharmacist has read real output against real reports and signed it off.
5. **No free-tier model provider.** Free tiers train on what is sent, allow
   human review, and forbid sensitive data.
6. **A teleconsultation records who the patient is and that they consented.**
   Anonymous teleconsultation is not permitted in India.
7. **No numbers in any user-facing text**: no patient counts, no success rates,
   no hospital names, until there are real ones.

## 5. Interface rules

The app inherits the website's visual language through `brand/tokens.json`,
which is copied from the website repository and never edited here. If a token
needs to change, it changes in the website repository first.

- Warm paper background, violet as the brand colour, mint only where something
  has become clear or finished.
- Editorial typography: Eczar for headings, Mukta for text, both covering Latin
  and Devanagari.
- **No**: gradient blobs, glassmorphism, glowing orbs, sparkle or robot icons,
  emoji, stock photography, rows of identical icon cards, or the words
  "revolutionising", "seamless", "cutting-edge", "empower", "unlock",
  "world-class".
- **No animation that delays reading.** Durations 150 / 300 / 600 ms. Reduced
  motion removes movement, including on pseudo-elements.
- Every control is at least 44 px for a thumb. Text meets WCAG AA.
- The app is used by frightened people on slow connections. Every screen must
  be usable at 320 px wide and readable in English, Hindi and Marathi.

## 6. The shared contract with the website

The same table is in the website's brief. Do not change it in one repository
only.

| Item | Value |
|---|---|
| `NEXT_PUBLIC_WEBSITE_URL` | The website's URL |
| `NEXT_PUBLIC_APP_URL` | This app's URL. Empty until A1 is deployed |
| Language codes | `en`, `hi`, `mr` in both repositories |

The website links to exactly these paths, carrying the visitor's language:

| From the website | Path in this app |
|---|---|
| Sign up | `/signup?lang={lang}` |
| Log in | `/login?lang={lang}` |
| Get your report explained | `/reports/new?lang={lang}` |
| Book a teleconsultation | `/doctors?lang={lang}` |

**These four paths must exist and work before `NEXT_PUBLIC_APP_URL` is set on
the website.** Until then the website shows "Early access opening soon" and
links to its contact page. A broken path here becomes a dead end there.

## 7. Milestones

| | Milestone | State |
|---|---|---|
| A0 | Decisions, documents and the shared contract | done |
| A1 | Skeleton, deployed, the four paths answering | done |
| A2 | Accounts | data layer done and tested; the rest blocked, see below |
| A3 | Consent and deletion | |
| A4 | Report intake, nothing stored | |
| A5 | The explanation | |
| A6 | Questions about the report | deferred, see ARCHITECTURE section 9 |
| A7 | Specialists and booking | blocked on real doctors |
| A8 | Hardening | |
| A9 | Launch | |

Order is deliberate. A3 comes before A4 because consent and deletion must exist
before anything sensitive can arrive. A1 is worth finishing early on its own:
it is what turns the website's buttons from a message into a working link.

A2 is split because only half of it can be built alone. The database schema and
its security policies are written and attacked against a real PostgreSQL in CI,
and they needed no account to build or to prove. Everything else — a sign-up
form that signs anyone up — needs a backend project that only the owner of this
product can create, and an email sender that can reach a patient rather than
only the project's own team. Those are in `docs/OPEN_QUESTIONS.md`.

A sign-up form that cannot sign anyone up would be the same false front that A1
deliberately avoided, so it is not built until it can work.
