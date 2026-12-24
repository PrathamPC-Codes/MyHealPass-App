# Open questions

Things that are not decided yet. Each says what it blocks, so the order to
answer them in is visible.

Nothing here is a guess. A question stays open until it is answered by the
person who can answer it.

---

## Blocking the next milestone

### 1. Is there a card for the model provider?

**Blocks:** A5 (the explanation), and therefore what A4 is worth building for.

A paid tier is required: free tiers train on what is sent, allow human review,
forbid sensitive data, and in some cases may not serve users in the EEA,
Switzerland or the UK. `ARCHITECTURE.md` section 6 has the detail.

The cost is small — a few hundred rupees a month at early-access volume. The
obstacle is that a card is needed at all, and the website brief says never to
pick anything needing one.

Three answers, any of which unblocks the work:

- **Yes, use a paid tier.** A0 to A9 proceed as written.
- **No card.** Ship A1 to A4 and A7, and write the explanations by hand at
  first. This costs nothing and is a genuine approach, not a compromise — it
  shows what patients actually ask before any of it is automated. It requires
  changing the product facts, which currently promise an automatic
  explanation.
- **Wait.** A1 to A3 are worth building either way and do not depend on this.

### 2. The contact email

**Blocks:** A2 (accounts cannot send a verification email from nowhere), and
it is already blocking the website.

Still `[FILL IN]` in the website's product facts. The app needs a real address
to send from, and patients need somewhere to reply.

### 3. The company name

**Blocks:** A3 (a consent notice has to say who is collecting the data), A8
(the privacy notice), and the website's about page.

Still `[FILL IN]`. "Registration in progress" is an acceptable answer if that
is the truth, but a consent record has to name somebody.

---

## Blocking later milestones

### 4. Are there any real specialists yet?

**Blocks:** A7 entirely.

A7 assumes verified practitioners with registration numbers that can be
checked. The website is collecting interest; until a real doctor has agreed,
A7 has nothing to build against. **A7 is scheduled by when doctors sign up,
not by when the code is ready.**

### 5. Who reviews the explanations before patients see them?

**Blocks:** A5 going live, not A5 being built.

There is no published safety baseline for plain-language explanation of
laboratory values, so the review is the baseline. A pharmacist reading real
output against real reports is the gate. This needs scheduling, not just
agreeing.

### 6. Regulatory counsel on the CDSCO classification

**Blocks:** A5 reaching a patient.

`ARCHITECTURE.md` section 2.3. The design stays well clear of the line between
explaining terminology and interpreting a condition, but staying clear of a
line is not the same as being certified to be on the right side of it.

### 7. Who answers a patient who replies?

**Blocks:** A9.

An app that explains medical reports will receive questions no software can
answer. Before launch there must be an agreed answer to "a frightened patient
has written in" — including the answer "we tell them we cannot advise and point
them to a consultation".

---

## Answered

Nothing yet.

---

## 8. A backend project, and an email sender that can reach a patient

**Blocks:** the rest of A2 — a sign-up form that signs anyone up.

The database schema and its security policies are written and attacked in CI
against a real PostgreSQL, which needed no account. Everything past that does.

Two separate things are needed, and the second is the one that surprises people:

1. **A backend project.** It cannot be created on the product owner's behalf.
   The free tier needs no card. Two limits matter later rather than now: a
   project with no traffic for a week is paused until someone wakes it, and the
   free tier keeps no backups. Neither is a problem while there are no patients;
   both are a problem at launch, when the table holds records of consent and
   losing them means losing the proof that consent was given.

2. **An email sender.** The built-in one sends two messages an hour and only to
   members of the project's own team, so it cannot verify a patient's address at
   all. A free sending service covers early access and needs no card, but it
   needs an address to send from, which is question 2 in this document.

**The address is settled: `github.io`.** Decided deliberately, with the costs
known, and not to be reopened without a reason that is new. What follows is the
record of what was accepted, so that a later decision is informed rather than
surprised.

- A domain does **not** require an international card. Indian registrars accept
  UPI and renew by invoice. That was wrong when it was first written here.
- Moving later is not free. Once accounts exist the address is written into
  verification links and live sessions, and changing it signs people out and
  breaks half-finished sign-ups. The cheap moment to move was before A2.
- The address is shared. See the constraint in `docs/ARCHITECTURE.md`: every
  site published from this account answers on the same origin, so none of them
  can be isolated from another in the browser.
