# MyHealPass App

The web app. It explains a medical report to the patient in their own language,
and lets them speak to an Indian specialist before they travel.

The information website lives in a separate repository and links to this one.

## Start here

| Read | For |
|---|---|
| `docs/PROJECT_BRIEF.md` | How this repository is worked on, and the rules the app must not break |
| `docs/ARCHITECTURE.md` | What is built, and why each decision was made |
| `docs/OPEN_QUESTIONS.md` | What is undecided, and what each thing blocks |

Read the brief and the architecture in full before changing anything. The
architecture records reasoning as well as choices, because a reader who knows
only the choices will undo them.

## The one thing to know first

**This app does not store medical reports.** A report is read for the length of
one request and then dropped. The database holds accounts, consent records and
bookings — no health data at all.

That is not a limitation to be fixed later. It is what makes the app's privacy
promise true by construction rather than by policy, and it is why several hard
problems — backups, breach exposure, deletion, storage cost — do not arise.
`docs/ARCHITECTURE.md` section 3 explains it in full.

## Status

Pre-build. A0 (decisions and documents) is the current milestone; no
application code has been written yet. The milestone table is in
`docs/PROJECT_BRIEF.md` section 7.

## Shared with the website

`brand/tokens.json` is copied from the website repository and is never edited
here. If a token has to change, it changes there first and is copied across, so
the two stay one visual system.

The four paths the website links to are listed in `docs/PROJECT_BRIEF.md`
section 6. They must work before the website is told this app exists.
