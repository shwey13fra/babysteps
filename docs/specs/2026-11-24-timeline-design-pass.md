# `/timeline` design pass — what the reference gives us, and what it would cost

2026-11-24 · proposal, nothing built · reference: a 21st.dev-style shadcn `timeline-02`
component supplied by the human · authority: `docs/design-system.md`, ADR-086, ADR-072, ADR-073

**The ask:** *"design the timeline inspired by this."* This document says which parts of the
reference survive contact with this product, which do not and why, and the one risk worth taking.
Three decisions at the end are the human's.

---

## 1. What the reference actually is

A **year-selector carousel**. A rail of pill buttons (2011 … 2016), one entry visible at a time,
a very large year numeral, a photograph, a `Learn More` link, and `framer-motion`
`AnimatePresence` sliding entries in and out. Built on Tailwind + shadcn/ui + Radix + lucide.

It is a good component for what it is for: a company history page, where the content is a
**story the reader browses** and no single entry is urgent.

---

## 2. Three reasons it cannot be adopted as given

### 2a. The information model is inverted — this is the one that matters

`/timeline` answers three questions at once: **where am I, what is next, what is already late.**
The design system states the mechanism in §4: *"Dates sit in their own column and align; the eye
scans one axis"*, and the today band *"answers 'where am I' before they read a word."*

A carousel shows **one deadline at a time, chosen by a reader who must already know which one they
want.** That is the opposite of the job. Specifically it would destroy:

- **the today band** — the product's single bold moment (§1), and the first thing a returning
  parent looks for;
- **scanning**, and with it **M2** (*100% of the six critical deadline items surfaced*): a parent
  cannot be shown to have seen six deadlines by a control that reveals one;
- **the dual-track split** — German and consular side by side is the product's *only*
  differentiator, and a one-at-a-time view hides it;
- **overdue awareness** — an item that is late is only late in relation to the others.

`Learn More` also fails §7 outright: a control names its effect. The existing row links say what
they are.

### 2b. Motion on `/timeline` is fenced off, and the fence is tested

ADR-086: **the brochure may move, the instrument may not.** `/timeline` has exactly one permitted
transition — the F2b birth diff — and *"nothing else moves."* Every animated selector is scoped
under `.landing`, and `tests/ui/landing.test.ts` **fails if one escapes**, because the fence is
otherwise one `className` away from leaking onto the screen a frightened person reads for a date.

`AnimatePresence` slide-in/slide-out on the timeline is precisely what that ADR exists to prevent.
It can be amended on instruction. It must not be widened quietly.

### 2c. The stack is not this project's, and the dependencies are not pre-approved

| Reference needs | This project has |
| --- | --- |
| Tailwind CSS | hand-written `app/globals.css`, one token set, measured in both schemes |
| shadcn/ui + `components/ui/` | no component library; components live beside their route |
| `motion`, `lucide-react`, `class-variance-authority`, `@radix-ui/react-slot` | **none of the four** |
| `cn()` / `@/lib/utils` | does not exist |

CLAUDE.md rule 5 names the dependencies that may be added without asking. **All four of these are
outside that list**, and Tailwind + shadcn is not a timeline change — it is a project-wide
restyling that would re-open ADR-073 (the two greys that measured below AA) and ADR-087 (the dark
set), both of which were settled *by measurement* rather than by preference.

Also: photographs. Every reference entry carries a stock image. We have none, and a statutory
deadline should not wear one — it is the register mismatch the Google stork-and-teddy-bear note
already warns beta testers about.

---

## 3. What the reference is genuinely right about

Stripped of its stack, the reference makes one claim this timeline does not yet make:

> **A timeline should show time, not just a list of dated rows.**

Its year rail gives the reader a *span* — a sense of distance between entries. Our timeline has
twelve rows with exact dates in a 56px gutter and **no sense of proportion at all**: the three
weeks before the birth and the eleven months of the consular tail are the same 24px apart. The
dates are correct and the *shape of the year* is invisible.

That is a real gap, and it is the gap worth spending this pass on.

---

## 4. The proposal — three changes, one of them the risk

### 4a. SIGNATURE: the rail measures time

**Row spacing becomes proportional to the actual number of days between dates**, so the vertical
axis is a scale rather than a list index. The cluster of five deadlines around the birth compresses
into a dense block; the Indian passport eleven months later sits visibly far down the rail. The
instrument then *looks* like what it is: a `Fristenkalender`, where distance on the page is distance
in time.

This is the one aesthetic risk in the pass, and the justification is that it is **information, not
decoration** — it is the device the reference gestures at, made literal, and it is drawn from the
subject's own world rather than imported from a component library.

**It must be capped, or it fails.** Raw proportion over a 14-month span puts a screen of empty
paper between two rows. Proposal: gap = `clamp(16px, k · √days, 96px)`, so ordering and relative
distance are preserved and read, while no gap can grow into dead space. The exact curve gets
decided against the real twelve-rule timeline, not in the abstract.

Cost: this is **not** CSS-only. The gap is per-row data, so `lib/ui/timeline-rows.ts` gains a
computed field and `tests/ui/timeline-rows.test.ts` gains cases — including the degenerate ones
(two items on the same day → minimum gap; a 400-day gap → the cap; an empty `before` list).

### 4b. STRUCTURE: month markers in the gutter

A month label in the date gutter where the month changes — `November`, then the dates under it in
13px as now. The design system already licenses this device: the gutter is the structural decision
that *"makes this feel like a deadline instrument rather than a task list."*

This passes the test the reference's own numbering fails: **it encodes something true** (time
passing) rather than decorating. `01 / 02 / 03` markers would not — the twelve rules are a
chronology, and a reader never needs to know a deadline is "the fourth one".

Pure CSS plus one grouping pass in the view model. Existing tokens: `--ink-3`, 13/18.

### 4c. POSITION: the today band becomes sticky

Once the reader scrolls past it, *"where am I"* becomes unanswerable — which is the one question
§4 says the band exists to answer **before they read a word**. Pinning the 2px rule and its
`today · week 32` caption to the top edge while the band is off-screen keeps that answer available
at any scroll depth.

**This is `position: sticky`, not an animation**: it never starts on its own initiative, which is
the test ADR-086 as amended applies to control feedback. I am flagging it rather than assuming it,
because it is the one item here that touches the motion fence's edge.

### 4d. Cut, deliberately

Removed from the reference and from my own first draft, in the order a design review would cut them:

| Cut | Why |
| --- | --- |
| The large year/week numeral | §1: **one bold moment per screen**, and the today band already owns it. A competing 80px numeral would take the page's single emphasis away from the thing a parent is looking for. |
| The gradient fade overlays | Decoration that carries nothing. |
| A jump/scrubber control | Twelve items is two or three screens. A navigation control for twelve rows is an accessory. |
| Badges / pills | Chips already exist and mean something specific (`in 9 days`, `was due 3 days ago`). A decorative badge would dilute a signal that currently fires only when it is true. |
| Images, `Learn More`, carousel, `AnimatePresence` | §2a, §2b above. |

---

## 5. One technical fact that constrains all of this

`app/timeline/body.tsx` has **no hooks and no `"use client"`**, deliberately: it renders in both the
owner's client page and in `/share/[token]`, which is a Server Component verifying a signed token.
*"One component, so a share link cannot drift into looking like a different product."*

So every change above lands on the partner's shared view too — which is correct and wanted, but it
means **nothing here may introduce client state**. 4a and 4b are data on the view model; 4c is CSS.
All three survive that constraint. A carousel would not: it is `useState` by construction, and
adopting it would either break the share view or fork the component.

---

## 6. Decisions owed — this is A1 of the 2026-11-19 prep, finally being answered

| | Question | My recommendation |
| --- | --- | --- |
| D1 | **Is the stack changing?** Tailwind + shadcn + Radix + lucide + motion, or this project's own CSS and tokens? | **Own CSS.** The reference's value is its idea, not its implementation, and the idea survives the translation. Adopting the stack re-opens two ADRs that were settled by measurement. If you want shadcn for its own sake, that is a legitimate call — but it is its own project, scoped separately, and not this pass. |
| D2 | **Is the motion fence amended?** | **No for transitions** (4a/4b/4c need none). **Your call on `position: sticky`** in 4c — I read it as layout rather than motion, but ADR-086 is yours, not mine, and I would rather ask than widen it quietly. |
| D3 | **Structure or styling?** 4a and 4b change what the timeline *says* (proportion, month grouping), not just how it looks. | **Structure, and bounded to these two.** No row is re-ordered, no text is re-worded, nothing is added or removed from what a row claims — so rules 12 and 13 are untouched. If you want styling only, drop 4a and the pass becomes 4b + 4c, which is a day's work with no engine change. |

---

## 7. Sequence, if approved

The suite is **RED** as of this morning (§0 of the feature audit: two clock-dependent tests in
`tests/ui/birth-diff.test.ts`). Nothing here should be built on it. Order:

1. Fix the two failing tests (audit §10 Track A item 1).
2. 4b month markers — smallest, visible immediately, no engine change.
3. 4c sticky band — CSS only, pending D2.
4. 4a proportional spacing — view-model change plus its tests and its degenerate cases.
5. Look at it on a phone at 380px in **both** schemes before calling any of it done. The project's
   own history is unambiguous here: *a photo found what thirteen checks could not.*

---

## 8. Built — same day, after the three rulings came back as recommended

D1 own CSS · D2 sticky allowed as layout · D3 structure, bounded. What shipped against §4:

| | Planned | Built |
| --- | --- | --- |
| 4a | Proportional row spacing, capped | **Yes.** `railGapPx` = `clamp(0, 10·(√days − 1), 96)`, measured per rail. |
| 4b | Month eyebrows on each month change | **Substituted.** See below. |
| 4c | Sticky today band | **Yes.** `position: sticky; top: 0; z-index: 2`, on `--paper`. |

### The substitution, and why

Month eyebrows were cut during the build and replaced by **interval labels inside the gaps**
(`4 months`, `8 weeks`, `5 weeks`) for gaps of 28 days or more. Three reasons, in order of weight:

1. Up to ten dividers across twelve rows is noise, not structure.
2. They are a **second answer to the question 4a already answers**. Proportional spacing shows the
   shape of the year; month names restate it less precisely.
3. The interval label does something eyebrows cannot: it **makes the cap honest**. Above 96px the
   rail stops growing, so the distance alone understates an eleven-month wait. The label carries
   the number the compression hides, and only appears where that compression is happening.

### What the build found that the plan had not

**The rail was already broken, and had been since the mockup.** `.rail` lives inside `.row`, which
carries 22px of bottom padding, so the 1px line stopped between every pair of rows. Invisible while
every break was identical — and fatal the moment a gap can be 96px, because the dots would float
with no rail between them. It is now drawn once by `.tl::before` at `calc(18px + var(--gutter) +
11px)`. `.rail` stays as the dot's positioning context and paints nothing.

A second, smaller one: the first `gapLabelFor` had a `months === 1 ? "1 month"` branch that is
**unreachable** — the weeks arm covers everything below 60 days. Removed rather than left reading
as thoroughness, and the boundary is pinned by a test that scans all 400 intervals for it.

### Measured, not asserted

Rendered at `localhost:3000/timeline`, due date 2026-12-20, and sampled from the live page:

| Check | Result |
| --- | --- |
| `.tl::before` renders | `content:""`, `background rgb(220,228,228)` = `--rule`, `width 1px`, `left 85px` |
| Dots sit on the line | rail x **565.9**, four dot centres all **565.4** — 0.5px, sub-pixel |
| Gaps are the computed ones | 5 Jul→1 Nov **96px** (capped) + `4 months` · 1 Nov→1 Nov **0px** · →8 Nov **16px** (7d) · →20 Dec **27px** (14d) |
| The two rails measure separately | first row of `after` (6 Dec) carries no gap |
| The band pins | `sticky / top 0 / z-index 2 / rgb(244,247,247)`, and seen pinned while scrolled into 2027 |
| Label does not foul the rail | right edge **554.4** against rail **565.9** |

Gates: **1063 tests / 44 files**, typecheck clean, lint clean (one pre-existing warning in
`scripts/ingest/parse.ts`, untouched), production build green, `/timeline` **still prerendered
static** so the under-2s budget is not at risk. Contrast 56/56 and security posture 17/17 both
still pass — no new hex was introduced, only `--rule`, `--ink-3` and `--paper`, so the dark scheme
follows by construction.

**Not claimed:** no phone, no 380px (window resizing did not take effect in this environment
either), and no dark page has been rendered. The dark scheme is argued from the tokens used, not
observed.

---

## 9. The accessibility review that followed, and what it caught

Run with the `ui-ux-pro-max` guideline database in **review mode only**. Its design-system
generator was deliberately not used: `docs/design-system.md` is authoritative here per CLAUDE.md,
and persisting a generated `design-system/MASTER.md` into this repo would create a competing source
of truth over decisions that were settled by measurement (ADR-073, ADR-087).

**One real defect, introduced by §4c earlier the same day.**

`"focus not obscured" --domain ux` returned WCAG 2.2 AA **2.4.11 Focus Not Obscured (Minimum)**,
severity High: *"Do: offset sticky UI with scroll-padding ... Don't: let headers footers banners
cover focus."* The today band had just become sticky.

Reproduced rather than assumed, and the first two attempts **failed to reproduce it** — tabbing
forward scrolls a link to the *bottom* edge, and tabbing backward happened to clear the band by
7px at this viewport, on padding that only exists because of the new rail gaps. The defect appears
when the focused element lands flush at the top of the scrollport, which is what a shorter viewport
produces:

| | obscured links | worst case |
| --- | --- | --- |
| before | **4 of 12** | two links **100% hidden** behind the band |
| after `scroll-padding-top: 38px` | **0 of 12** | — |

Re-measured from the stylesheet after the edit, not from an injected style. The number is pinned by
a test in `tests/ui/foundation.test.ts` that reads `.today`'s padding and `.today .cap`'s
line-height out of `globals.css` and requires `scroll-padding-top` to be at least their sum —
because a magic number that must stay larger than a number computed elsewhere in the same file is
exactly the pair this project keeps finding drifted apart. Both mutants caught: trimming it to 10px
fails one assertion, deleting it fails two.

**One decision confirmed.** `"decorative icon aria hidden" --domain icons` returned the rule
*"if decorative beside visible text, set `aria-hidden='true'`"* — which is the gap label's case
exactly, since both dates either side are already announced. The call stands, now on a cited rule
rather than my judgement alone. The same result recommends Phosphor/Heroicons; **not taken** — this
product ships no icon library and adding one is outside rule 5.

**One search returned nothing usable.** `"redundant decorative text screen reader" --domain ux`
came back off-target (error summaries, redundant form entry). Retried once, narrower, per the
skill's own contract. Reported as no verified match rather than stretched to fit.

Gates after the fix: **1065 tests / 44 files**, typecheck clean, build green, `/timeline` still
prerendered static.

---

## 10. "Why are these two in boxes?" — the question that found a provenance gap

Asked by the human against the running build, with a screenshot. Two rows sharing **12 Apr 2027**,
one boxed and one not. Checked against the engine rather than guessed:

| Gutter date | Status | Window opens | Boxed |
| --- | --- | --- | --- |
| 14 Dec 2026 — midwife | `current` | 19 Oct 2026 | yes |
| 12 Apr 2027 — Mutterschutz notice | `current` | **19 Oct 2026** | yes |
| 12 Apr 2027 — Elternzeit notice | `upcoming` | **8 Feb 2027** | no |

Not a defect in the box: `.item.current` means *the window is open*, per §5. The defect is that
**nothing on the row said so.** Both 12 Apr rows read `German offices · counted from your due date`
— identical — so the only carrier of the most actionable fact on the screen was a border. That is
design rule 1 broken by the product's own first principle: *nothing on screen without provenance.*

**Ruled by the human: both labels.** ADR-090. `Open now` on open rows, `Opens 8 Feb 2027` on ones
that have not opened, because the asymmetry was what confused the reader — seeing `Opens 8 Feb`
on the unboxed row is what makes the pair make sense.

**Two silences I chose and would defend.** Overdue says nothing (the red chip carries it, and
`Open now` beside *was due 3 days ago* softens a deadline §7 forbids). An estimated item names no
window date — that window is computed from the due date until the birth is recorded, so `Opens
1 Jun` would assert precision we do not have, and `counted from the birth` already says it cannot
be open.

**The test gap this exposed, which is worse than the defect.** The change rewrote the metadata line
on *every* row and **1065 tests stayed green**. Nothing in the suite asserted what that line says.
Five tests now pin it, including the screenshot pair itself — and the control is
`expect(mutterschutz.line).not.toBe(elternzeit.line)`, because asserting each line separately would
not catch a label that stopped depending on the window. Mutation-tested: making `upcoming` say
`Open now` fails two.

**Cost, measured rather than estimated**, by constraining the shell to 380px and counting wrapped
lines: four rows go from one line to two (eight already were), all twelve now wrap to two, and
there is **no horizontal overflow**.

Gates: **1070 tests / 44 files**, typecheck clean, build green.
