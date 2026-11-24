# Feature-completeness audit — the agreed features, against what is actually live

2026-11-24 · audited at `bc0b363` + one uncommitted docs change · live origin
`https://babysteps-germany.vercel.app`

**The ask:** "what else should I check for, as per agreed features — let's get it all finalized,
then the design thing can be made better." This is that list. Authority: PRD §4 (MoSCoW), §4.1
(F1–F9), §6 (FR1–FR9), §8 (privacy/trust), §9 (M1–M3), plus the playbook's Phase 7 VERIFY gate.

Everything below is measured or read from the tree today. Where something is a decision rather
than work, it says so.

---

## 0. The baseline moved while nobody was looking — the suite is RED

```
npm run typecheck   clean
npm test            Test Files 1 failed | 43 passed (44)
                    Tests      2 failed | 1047 passed (1049)
```

Both failures are in `tests/ui/birth-diff.test.ts`:

| test | assertion | got |
| --- | --- | --- |
| `moves at least one date for a birth before the due date` | `days_early > 0` | `-3` |
| `builds heading, rows and note from one response` | arrival contains `"early"` | `"3 days late"` |

**Root cause, not a flake.** The fixture mixes a frozen date with the real clock:
`PROFILE.due_date` is hard-coded `2026-11-15` (`birth-diff.test.ts:25`), while the birth under test
is `daysAgo(6)` (`:37`, `:144`) — derived from the clock because `IntakeProfile` refuses a
`birth_date` in the future. On 2026-11-24 that birth is **2026-11-18, three days AFTER the due
date**, so the "early" path the two tests were written for no longer runs.

These tests passed on the day they were written and have been false since **2026-11-21**. Nothing
flagged the crossing. This is the project's recurring shape again: the check and the thing checked
drifted apart and nothing errored.

**Proposed fix (not applied — rule 3).** Derive the due date from the clock in the same place the
birth is derived, so the gap is fixed forever instead of the dates being fixed: in the
`POST /api/birth-preview` block use a profile whose `due_date` is three days in the future with
`BIRTH = daysAgo(6)`, making the birth always **9 days early**. Then assert the *number* (9), not
the word "early" — a sign error cannot pass a number. Per rule 16 the same commit keeps a control
that the late path still reports late.

**The class, which is worth more than the instance.** Four test files read the real clock:
`tests/timeline/schemas.test.ts`, `tests/ui/ask-api.test.ts`, `tests/ui/birth-diff.test.ts`,
`tests/ui/timeline-api.test.ts` — and each also carries hard-coded 2026/2027 dates (8, 2, 20, 3
occurrences). Three pass today. Whether any of them is the next time bomb has not been checked.

---

## 1. The agreed features, one row each

| | Feature (PRD) | Verdict today |
| --- | --- | --- |
| F1 | Guided intake, 7 questions, no account | **Done.** 7 questions in `app/intake/questions.ts`; `insurance` is a stated GKV assumption, not a question, and the assumption is visible on `/intake` and `/how-it-works`. |
| F2 | Dual-track timeline, computed deterministically | **Done.** 12 rules (10 federal, 2 consular), engine pure TS, `DO_NEXT_LIMIT = 3` and "check if this is done" both present — PRD §5's top-3 and greyed-past behaviour. |
| F2b | Birth event and the diff | **Done** — but see §0, the only two failing tests in the project are here. |
| F3 | Item detail: plain English, consequence, documents, source + as-of | **Built, but two content defects below (§2, §3).** |
| F4 | RAG Q&A, cited, medical deflection, calibrated refusal | **Built. Entry point incomplete (§4).** |
| F5 | Calendar export (ICS) | **API complete; the whole-timeline control was ruled REQUIRED and is not built (§5).** |
| F6 | E-mail reminders | **Deliberately deferred post-beta** (ruled 2026-11-15). `/api/cron/reminders` is a 501 stub, nothing schedules it, no subscribe control exists anywhere — verified, so there is no dead promise in the UI. This is the one MoSCoW **MUST** the beta ships without, by decision. |
| F7 | Partner share link, read-only, signed | **Done.** `/api/share`, `/share/[token]`, stale banner. |
| F8 | Trust page, permanent disclaimer, security baseline | **Done.** `/how-it-works`, `/impressum` (env-rendered), `/datenschutz`, ten headers, `/dev` shut, rate limits, RLS. Open items are *verifications*, not build (§8). |
| F9 | Letter decoder (P2 stretch, OQ3) | **Absent, as designed.** Gated on your explicit "proceed-F9". Needs a one-word ruling to be closed rather than open (§9). |
| FR8 | Printable per-office checklists (SHOULD) | **Partial.** `documents` renders per item and `@media print` exists in `globals.css`, so one item prints. There is no per-office consolidated list. Needs a ruling. |
| PRD §5 | Return visits: "rule updated on <date> — answer refreshed" | **Not built.** No change-detection flag reaches a timeline item. Phase 2.5 in the roadmap, but §5 lists it in the core flow. Needs a ruling: beta or post-beta. |

---

## 2. A live "official source" link that goes nowhere — on the differentiator

**Measured against production, not the local build:**

```
curl -s .../item/consular_birth_registration | grep -o 'href="TBD[^"]*"'
→ href="TBD — no verified source yet"
```

Three rules carry `source_url: TBD — no verified source yet` —
`consular_birth_registration`, `indian_passport_newborn` (`data/rules/consular_india.yaml:47,79`)
and `hospital_registration` (`data/rules/german_federal.yaml:227`). The item page renders it
straight into the anchor (`app/item/[id]/page.tsx:117-125`), so "Where this comes from" is a live
link that resolves to `/item/TBD%20—%20no%20verified%20source%20yet` → 404.

Both consular rules are the product's **only** differentiator. MUST F3 is "link to the official
source with an 'as of' date", and D3 named official links as the first trust blocker.

**Why nothing caught it.** The check exists — in the other loader. `tests/consular/consular.test.ts:52`
asserts the consular *corpus* loader **rejects exactly this string**, and `:179` requires
`^https?://` on every entry. The *rules* loader asks only for `z.string().min(1)`
(`lib/timeline/rules.ts:77`, `lib/schemas.ts:125`). Two loaders, one of them guarded.

**Two ways out, and they are different decisions:**

- **(a) Real URLs.** Yours to supply — `docs/consular-curation-worklist.md` exists for this, and a
  consular source cannot be fetched and trusted by me without your review.
- **(b) Render no link when there is no source.** Code, small: show the `source_ref` and
  "not yet checked by us" as text, no anchor. Honest immediately, and it does not block on you.

**Recommendation: do (b) now and (a) when you have the sources.** Then tighten the rules loader to
the consular loader's rule, so a placeholder URL cannot ship again — with the control that proves
the check can still fail (rule 16).

---

## 3. Eleven of twelve deadlines tell the reader "not yet checked by us"

| rule | `source_status` | `verified_on` |
| --- | --- | --- |
| `elternzeit_notify_employer` | `verified` | 2026-10-01 |
| the other **11** (incl. both consular) | `needs_manual_verification` | `null` |

`asOfLabel` (`lib/ui/item-view.ts:104-107`) renders that as **"not yet checked by us"** on every
item page *and* inside every `.ics` description (`lib/ics/events.ts:88`). So a parent who imports
the timeline gets eleven calendar entries whose source line says nobody checked it.

This is not a defect — it is the honest rendering of real state, and the honesty is correct. But it
is the **largest single gap against MUST F3 and metric M3**, and it is the one item on this list
that **only you can close**: it means opening each `source_url`, confirming the provision still
says what the rule claims, and setting `verified_on`. Ten federal rules, nine of which point at
`gesetze-im-internet.de` and are quick; the two consular ones are the slow ones.

**My read:** inviting beta families onto a timeline where 11 of 12 deadlines say "not yet checked
by us" spends the trust the product is built to earn. This belongs before the invites, not after.

---

## 4. F4 is a MUST for "any timeline item", and no item links to it

PRD §4 MUST: *"RAG Q&A **on any timeline item** and free questions."* FR4 the same.

Today `/ask` is reachable from exactly one place — `app/timeline/page.tsx:156` — and takes no item
context (`app/ask/page.tsx` has no `searchParams`, no item prop). From `/item/[id]`, the page a
parent reaches from a calendar event, there is **no way to ask about the thing they are reading**.

Small work: an "Ask about this step" link on the item page, and `/ask` seeding the question box
from an item id. The question still goes through the same guarded `/api/ask` — no new surface, no
rule-8 change.

---

## 5. The whole-timeline calendar export has no button

`POST /api/ics` with `item` absent returns the **entire** timeline — built, tested, live. There is
no control for it: `app/timeline/body.tsx` contains no calendar reference at all. The only export
control is per-item (`app/item/[id]/add-to-calendar.tsx`).

This was **ruled REQUIRED, not optional**, on 2026-11-15, on the explicit reasoning that with F6
deferred the ICS export is the only thing carrying **M2** — and *"a parent will not tap through
twelve item pages, and this is what the invite points at."*
(`knowledge/plans/2026-11-14-phase-7-plan.md`, Stage G.)

It is the cheapest high-value item on this list: the endpoint, the filename, the alarm and the
tests all already exist.

---

## 6. `/api/ask` takes >45s against a 3s budget — still unmeasured

One observation of **>45s** on a real question, and three sequential round-trips behind it:
`classifyMedical` → `retrieve` → `answerOrRefuse`. **Which hop is slow is unknown.** One
instrumented run, free, settles it. Guessing which to parallelise is not a plan.

This is the worst thing a beta user currently experiences, and the beta invite is already written
to apologise for it ("free infrastructure, an occasional slow first response"). Measure first.

---

## 7. M1 / M2 / M3 — what each metric can honestly claim today

| | Target | Can we claim it |
| --- | --- | --- |
| M1 | actionable clarity < 5 min (median), and the <2s load bar | **No.** The <2s figure was measured on the **old** text `/`; today `/` is a three-screen sequence with a six-second animation. Still prerendered static with an inline-SVG hero, so the budget should hold — but the measurement is **stale** and no phone has timed the new page. Needs a device. |
| M2 | 100% of the six critical deadlines surfaced before the window opens | **Partly.** The engine surfaces them; the *delivery* mechanism in the beta is the ICS export, whose whole-timeline control does not exist (§5). The permanent caveat also still applies: *measured without a live reminder loop.* Also: **which six** has never been written down against the twelve rule ids. |
| M3 | ≥95% answers with a correct official citation, zero hallucinated legal claims | **Yes, with the documented misses.** `docs/phase-5-exit.md` at `e223aeb`: citation validity **100% (two samples)**, criticals adjudicated **0**, deflection **10/10**, retrieval 82.1% — and **two gates missed and said so**: required elements 72.9% vs 75%, REFUSE 6/8 vs 7/8. **Do not quote the later `2026-11-06-iter13-judge-v6-1` run** — it states on its own face that it is not a valid baseline (4 of 48 rows unmeasured, citation figure invalid). A fresh baseline is **~$3.07** and is a spend decision, not a blocker. |

---

## 8. Phase 7 VERIFY items still open — verifications, not building

Free / here:
- `securityheaders.com` on the live origin → A or B, nothing red
- anon-key select against production → zero rows
- no cookie banner needed — **verified in a browser**, not assumed
- the three red entries in the Vercel build log that appeared despite success

Costs ~20 classifier calls:
- rate-limit loop against production → 429 at 21

Yours only:
- the DPA acceptance dates (Vercel, Supabase, Anthropic, Resend, Upstash) and the Supabase
  project-ref match
- the Vercel Analytics plan question

Device (nothing on this list has ever been seen on a phone):
- dark mode on a phone · 380px · the stork at 5 inches · `/intake` thumb-only · an `.ics` into
  **both** Google and Apple Calendar (alarm present, shows **Free** not Busy, URL opens the item)
- a screen-reader pass — never run, and the landing added an **icon-only** back arrow and a
  self-advancing sequence, the two shapes that look finished and read as nothing
- **the friend's first journey, watched in silence** — the single highest-value item in the phase

---

## 9. Not built, and each needs one word from you

| | Item | My recommendation |
| --- | --- | --- |
| a | **F9 letter decoder** — P2, gated on "proceed-F9", OQ3 | **Out of v1.0-beta.** F1–F8 are not all green yet, which is the condition the PRD set. |
| b | **FR8 per-office printable checklists** (SHOULD) | **Out of beta**, and say so. Per-item documents already print. |
| c | **PRD §5 "rule updated" flag on return visits** | **Out of beta** — it needs corpus diff detection, which is Phase 2.5. |
| d | **Analytics `first_visit → timeline_rendered`** (Stage G) | **In**, if M1 is to be measured at all — and GDPR-conformant only (§8). Blocked on your Vercel Analytics plan answer. |
| e | **README** | **In, and overdue.** The public repo's README currently says the code *"is not yet deployed or usable."* It has been live for eight days. |
| f | **Beta kit** — invite, task list vs M1–M3, exit questionnaire | **In.** Nothing exists in `docs/` yet. |
| g | **ADR index backfill 022–085** | Out of the critical path. Mechanical, flagged in `docs/adr/README.md`. |
| h | **Publishing `knowledge/`** — unruled since 2026-11-16 | Prep at `plans/2026-11-16-publish-decision-prep.md`. |

---

## 10. Recommended order

Everything in **A** is code I can write now with no input from you. **B** is yours. Design work
(the look-and-feel workstream, A1 of the 2026-11-19 prep) starts after A, which is the sequence you
asked for.

**A — in this order, each verified before the next**

1. **§0** fix the two failing tests properly (clock-derived fixture, assert the number, keep the
   control). *Nothing else should be built on a red suite.*
2. **§2(b)** stop rendering an anchor when there is no source, and tighten the rules loader to the
   consular loader's rule, with the failing control.
3. **§5** "Add all dates to calendar" on `/timeline`.
4. **§4** "Ask about this step" from the item page, and `/ask` accepting an item.
5. **§6** one instrumented `/api/ask` latency run — measure, then decide. Free.
6. **§9e** rewrite the README truthfully. It is the public face of a public repo.
7. Commit the uncommitted `docs/specs/2026-11-18-…` close-of-session section (`docs:`).

**B — yours, and §3 is the one that matters most**

1. **§3** verify the nine `gesetze-im-internet.de` sources and set `verified_on`. This is the
   biggest trust gap in the product and nobody else can close it.
2. **§2(a)** the two consular source URLs.
3. The rulings in §9 — six of them are one word each.
4. The device pass in §8. If you get ten minutes with a phone: the `.ics` into both calendars, and
   dark mode. They close the two oldest unverified claims in the project.

**Then** design.

---

## 11. Both API keys are dead — and one of them takes `/api/ask` down in production

Added during the same session, after the human reported "the Anthropic API key has expired."
Measured with the project's own liveness gate (`scripts/preflight.ts`, ADR-055), which costs a
fraction of a cent. The key value was never printed, read or logged at any point.

### The two keys fail for different reasons

| key | result | what it actually is |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | `401 authentication_error` — *"invalid x-api-key"* | **Rejected, not expired.** Anthropic keys do not lapse on a timer, and this is not credit exhaustion either — that returns a 400 naming the credit balance, which is the case ADR-055 was built for. A 401 of this shape means the key was **revoked, deleted or rotated** in the Console. |
| `EMBEDDING_API_KEY` (OpenAI) | `401 expired_secret_key` — *"Your API key has expired."* | **Genuinely expired**, exactly when this repo predicted: `preflight.ts:318` says *"lapses ~2026-11-21"*, and today is 2026-11-24. |

### The stored value is not the problem — checked before blaming the Console

`.env.local`'s value is well formed: **106 chars**, the correct Anthropic key prefix, no quotes,
no leading or trailing whitespace, **no trailing `\r`** (the file is LF, not CRLF), pure ASCII.
On Windows a stray `\r` from CRLF produces exactly this 401 with a perfectly valid key, so this
was ruled out first. The value is being read correctly and refused upstream.

### What this breaks, and the part that matters

**`/api/ask` is down in production right now** — and it fails in the worst available shape.
Measured against the live origin:

```
POST /api/ask  "When must I register the birth at the Standesamt?"
→ HTTP 200, 1.33s
   {"kind":"deflected","reason":"medical",
    "text":"Please contact your Frauenarzt … now — today, not at your next appointment …
            the on-call medical service is reachable on 116117 … call 112."}
```

A plainly administrative question comes back as an **urgent medical deflection**. The mechanism is
by design: `classifyMedical` **fails closed** (`lib/rag/guards.ts:93-100`) and deliberately uses the
*urgent* branch, on the correct reasoning that *"telling someone to contact their practice now is
never dangerous, while withholding it from someone who is bleeding is."* With the key refused,
every question — medical or not — takes that path.

**The defect is not the fail-closed guard. It is that the outage is invisible to the reader.**

1. `GuardDecision` already carries `source: "classifier" | "fail_closed"` and an `error`, precisely
   so an outage cannot be mistaken for a verdict (ADR-067). **The `/api/ask` response does not
   expose either.** From outside, an outage and a genuine clinical classification are byte-identical.
2. `app/api/ask/route.ts:49` already holds the right sentence — *"Answering questions is temporarily
   unavailable. Your timeline, your dates and everything saved on this phone still work."* — and in
   this failure mode **it is unreachable**, because the guard deflects before anything can reach it.
3. So a parent asking about the Standesamt is told to phone a doctor today. For a product whose
   liability line *is* medical deflection, spending that message on an outage devalues it.

This is the same shape as §0 and §2: the distinction exists in the code and does not reach the
place it was built for.

**Proposed, not applied — this needs a ruling, because it touches the medical boundary.** When
`source === "fail_closed"`, keep deflecting (the guard's priority is right and must not be weakened),
but have the response say that the answer layer is unavailable *as well as* naming the clinical
route — so the message is honest about why it cannot answer, without ever withholding the urgent
redirect. Rule 12/13 untouched: no deadline claim, no individual assessment.

### What is NOT broken

`/timeline`, `/item/[id]`, `/intake`, `/birth`, `/api/ics` and `/api/share` never call a model —
every date comes from `data/rules/*.yaml` on disk (ADR-076). The product's core is unaffected.

### What this blocks on this audit's own list

| item | blocked? |
| --- | --- |
| §10 Track A items 1, 2, 3, 4, 6, 7 | **No.** None of them calls a model. The build work continues. |
| §6 the `/api/ask` latency run | **Yes** — needs a live key, and the number would be meaningless against a failing classifier. |
| §7 a fresh eval baseline (~$3.07) | **Yes** — needs a live key *and* credit. |
| Re-ingestion / `embed.ts` | **Yes** — needs the OpenAI key replaced. Not needed to serve. |

### Yours, in order

1. **Create a new key in the Anthropic Console** and replace it in `.env.local` **and in Vercel
   production env** — production is serving the old one. `scripts/preflight.ts` is the check.
2. **Create a new OpenAI key** for `EMBEDDING_API_KEY`. Lower priority: only ingestion needs it.
3. Set `remaining_usd` in `data/eval-budget.yaml` after the top-up, so the coverage gate (the
   second and more important of ADR-055's two gates) is not running on a stale figure.
4. **Decisive verification** once the Anthropic key is replaced in Vercel — re-run the same request
   and expect `kind: "answered"` with at least one citation, not a deflection:

```
curl -X POST https://babysteps-germany.vercel.app/api/ask \
  -H 'content-type: application/json' \
  -d '{"question":"When must I register the birth at the Standesamt?","profile":{...}}'
```
