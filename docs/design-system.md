# BabySteps Germany — design system v1 (calm-clinical)

Supersedes the cream/teal/violet tokens referenced in the v1 brief §2, which weren't in the handover pack.

---

## 1. The idea

The product's job is to take a hidden calendar of legal deadlines and make it visible and believable to someone who is anxious, tired, and reading in their second language. Two failure modes bracket the design. Too warm and reassuring, and it reads as a pregnancy blog — the survey respondent who trusts only official websites bounces. Too official, and it reproduces the exact aesthetic that is currently frightening these families: the Amtsschreiben, the dense grey block of German they photograph and paste into a translation app.

The resolution is to borrow the *structure* of German administrative paper and drop its *texture*. A Fristenkalender has a date gutter, a hairline rule, a reference number, a stamped as-of date. Those devices carry real information and they read as institutional. What makes official paper oppressive is density, justified grey text, boxed forms and no air. So: keep the gutter, the rule, the § reference and the date stamp. Give them generous space, one accent, and nothing decorative at all.

Three rules follow, and everything below is downstream of them.

**Nothing on screen without provenance.** Every date shows what it's counted from. Every claim shows its source and the date that source was checked. Every estimate is visibly an estimate. This is the trust mechanism, so it gets the design budget.

**One bold moment per screen.** On the timeline it's the today marker. In an answer it's the deadline. Everything else is quiet. Calm is produced by restraint, not by soft colours.

**The interface never sounds relieved or worried on the user's behalf.** No "Don't worry!", no "Great job!", no alarm language on anything that isn't actually urgent. Amber means a real deadline inside fourteen days.

## 2. Colour

One scheme, and it is this one (ADR-092, 2026-11-25). A deep violet ground, because `/` is a violet scene in every scheme (ADR-091) and a light product behind it meant the reader crossed from a dark hero into a pale grey form at the first tap. Two track colours, because the dual-track split is the product's differentiator and it has to be legible at a glance.

| Token | Hex | Use |
| --- | --- | --- |
| `--paper` | `#0D062D` | Page ground. The same value as `--bloom-base`, so the brochure and the product stand on one floor |
| `--surface` | `#18103C` | Cards, item rows |
| `--ink` | `#ECE8F6` | Primary text |
| `--ink-2` | `#B9B2D4` | Secondary text, explanations |
| `--ink-3` | `#A5A0C4` | Metadata, as-of dates, gutter labels. 13px only |
| `--rule` | `#2E2552` | Hairlines, the timeline rail, dividers |
| `--de` | `#5CCBBA` | German track |
| `--de-soft` | `#10332F` | German track fills |
| `--in` | `#B0A4F2` | Consular track |
| `--in-soft` | `#2C2070` | Consular track fills |
| `--warn` | `#E3A74A` | Deadline within 14 days — text |
| `--warn-soft` | `#2E2310` | Deadline chip ground |
| `--stop` | `#F49490` | Overdue — text |
| `--stop-soft` | `#331715` | Overdue chip ground |
| `--done` | `#A29DC1` | Completed items |
| `--on-de` | `#05221E` | The label on a `--de` fill — the primary button |
| `--accent` | `#8AA6FF` | **The action colour, product-wide**: buttons, links, focus rings, selected states. Deliberately neither `--de` nor `--in` — those two are the tracks, and painting actions in either would make "belongs to the German office" and "is a button" the same colour. Measured 23° off the consular violet (226 against 249) |
| `--on-accent` | `#0B1430` | The label on an `--accent` fill |
| `--skeleton` | `#241B4A` | The wait-state bars |
| `--art-far` | `#6B5BB5` | The stork's far wing. The one illustration colour that cannot be a text token — see §2c |

**The neutrals were re-grounded; the semantic hues were not.** `--de` is still the German teal, `--in` the consular violet, `--warn` amber, `--stop` red, `--accent` periwinkle. That is what keeps the differentiator alive on a violet page: a violet *ground* is not a violet *accent*, so `--in` still reads as "this belongs to the consulate" and `--accent` still sits 23° off it. The hue gap is more load-bearing here than it was on cool paper, and the test asserting it is now what stops a button reading as a track.

**Measured, not claimed.** §2 carried the sentence "every pairing clears WCAG AA" for three weeks while it was false — `--ink-3` sat at 3.13:1 and `--done` at 2.35:1, found by axe-core on the rendered pages, not by reading (ADR-073). Every pairing above was computed before this table was written; the worst is **5.80:1** (`--accent` on `--in-soft`), against 5.91 for the dark set it replaces. `tests/ui/contrast.test.ts` recomputes all of them from the stylesheet and fails with the pairing and the number if any hex moves.

`--ink-3` is restricted to 13px metadata and never used for anything a user must read to act. `--done` sits within one step of it, so **colour is no longer what distinguishes a done row** — the hollow dot and the dropped chip are (ADR-072). The amber and the red are lifted no further than everything else: this product must never look like it is flashing at a pregnant person, and that is more true in a dark room at four in the morning, which is when this screen will actually be read.

One pairing to keep an eye on: `--in-soft` is now violet on a violet page, sitting at 1.31 against `--surface`, where the German chip is teal and obviously other. It carries less on its own than it used to — which is survivable only because of the rule below.

Colour never carries meaning alone. The two tracks also differ by label and by a 3px left border; urgency also differs by a written phrase ("in 9 days").

## 2b. Colour — why there is no second scheme

There was one. ADR-087 added a measured dark set on 2026-11-18, because until then a phone set to dark rendered a page nobody had designed — no `prefers-color-scheme` rule anywhere, and a white `#FFFFFF` hard-coded into the primary button. ADR-092 removed it on 2026-11-25.

Not because it was wrong. Because `/` became a deep violet scene in *every* scheme (ADR-091), so keeping a light product behind it meant the clash was permanent for anyone whose device asks for light. One ground, not two.

**What it cost, stated rather than buried:** a reader whose device asks for light now gets the dark product anyway. That is a real user preference overridden, and it was chosen with the cost on the table.

**What survives it:** §2's values *are* the dark set, re-grounded from cool-teal-black to violet, so none of ADR-087's measurement is thrown away. `--on-de` exists for the same reason it always did — `--de` is a light teal and white on it reads at about 1.4:1. `--art-far` is `#6B5BB5` and not `#15242B` because the stork's body is `#FFFFFF` and a near-black wing dissolves into it; that pairing is picture against picture and no contrast arithmetic reaches it.

And ADR-073's lesson outlives both schemes. `tests/ui/foundation.test.ts` now fails if a `prefers-color-scheme` block reappears at all — because a second scheme that nothing measures is precisely how the original defect happened.

## 2c. Colour — the brochure

Added 2026-11-25 (ADR-091). A deep violet bloom with a frosted sheet on `/`, and on `/` only.

**Scheme-independent.** These values are the same in a light room and a dark one, because `/` is the one screen whose job is *"this is for me"* rather than *"this is accurate"* — the same boundary ADR-086 drew for motion. Every other route still answers to §2 and §2b. `tests/ui/foundation.test.ts` asserts these are declared once in `:root` and **not** redeclared in the dark block, which is what scheme-independent means in code rather than in prose.

| Token | Hex | Use |
| --- | --- | --- |
| `--bloom-base` | `#0D062D` | The deep ground of the scene |
| `--bloom-haze` | `#AA23DE` | The violet haze carrying the light across the top |
| `--bloom-glow` | `#FF6FFF` | The soft light from the upper right. Kept where the sky is and the type is not |
| `--bloom-glass` | `#7F70A7` | Tint of the frosted sheet |
| `--bloom-rim` | `#F0D8FF` | The rim light along a glass edge |
| `--cloth` | `#D7CCEF` | The stork's sling. It is `var(--cloth, var(--paper))` in the art, so only the brochure defines it and every other scheme keeps the `--paper` it had — on this ground `--paper` renders the sling as a dark cone rather than as cloth |
| `--art-ink` | `#15242B` | Marks drawn **on** the white artwork: the stork's eye, the baby's eyes and mouth, the pen nib |
| `--art-skin` | `#FBF1DC` | The baby's face |

**Marks on artwork are not text, and must not use text tokens.** The stork's body and head are `#FFFFFF` in *every* scheme, so anything drawn on top of them needs a colour that is dark in every scheme. The eye was `var(--ink)`, which inverts: near-black on white in §2, and near-**white** on white here — 1.05:1, so the bird had no eye at all. The baby's face was `var(--warn-soft)`, a dark brown oval on a pale quilt. This is the same family as `--art-far` and carries the same warning §2b already records about it: the pairing is picture against picture, no contrast arithmetic reaches it, and it is found by looking at the rendered page.

**The brochure runs the measured dark token set, in both schemes.** No new text colour is invented: `.landing` restates the §2b hexes, and the foundation test reads them back out of the dark block and compares, so the restatement cannot drift. `--bloom-base` is *darker* than dark `--paper` (relative luminance 0.0041 against 0.0075), so every pairing signed off in §2b holds here with more margin, not less. The single exception is `--art-far`, which must be `#6B5BB5` and not `#15242B`: on a near-black sky the far wing dissolves into the white body, and §2b already records that this pairing is picture against picture and that no arithmetic catches it.

**The opacity floor is what makes the type on glass testable.** Frosted glass makes contrast *positional* — the ground under a card is wherever that card sits over the bloom, and no stylesheet test can see it. So the sheet is **dark** glass at `--glass-a: 0.94`, and **all landing type sits on the sheet**; nothing is allowed onto the raw bloom, where `--ink` reads 1.98:1. That leaves two bounding grounds, both single hexes, both computed in `tests/ui/contrast.test.ts` from the tokens and the alpha:

| Pairing | Glass over `--bloom-base` — `rgb(51,41,82)` | Worst case, glass over `--bloom-glow` — `rgb(62,46,91)` |
| --- | --- | --- |
| `--ink` `#E6EDEF` | 11.19:1 | 10.15:1 |
| `--ink-2` `#AEBFC6` | 6.99:1 | 6.34:1 |
| `--ink-3` `#92A4AC` | 5.13:1 | 4.65:1 |

These are computed, not claimed — §2 carried a false AA sentence for three weeks (ADR-073). The floor was `0.88` in the first prototype pass, which put `--ink-3` at **3.40:1**, under AA, and `--ink-2` at 4.62. Dropping the alpha below the floor turns the contrast test red.

**Nothing here moves.** The bloom, the glass, the rim and the grain are layered gradients, a `backdrop-filter`, an inset `box-shadow` and one inline-SVG `feTurbulence`. That is deliberate and not incidental: ADR-086's fence is enforced by inspecting animated CSS selectors, so a JavaScript-driven effect would walk straight past it. See ADR-091.

## 3. Type

**IBM Plex Sans** for everything, **IBM Plex Mono** for statute references only.

Plex Sans is a workhorse with an engineered, institutional temperament rather than a friendly startup one, and its Latin Extended coverage handles German diacritics and the long compounds without the fitting problems Inter has at small sizes. Plex Mono appears in one place: the § reference. That is not a decorative monospace label — an Aktenzeichen is the thing German administration uses to say "this is the exact provision", and reproducing that convention is how a citation reads as a citation.

Self-host both via `next/font/local`. See the legal pack: a `fonts.googleapis.com` request is a live Abmahnung risk in Germany.

| Role | Size / line-height | Weight |
| --- | --- | --- |
| Screen title | 27 / 32 | 600 |
| Item title | 17 / 24 | 500 |
| Body, answers | 15 / 24 | 400 |
| Secondary | 15 / 22 | 400, `--ink-2` |
| Metadata, gutter | 13 / 18 | 400, `--ink-3` |
| § reference | 13 / 18 | 400, Plex Mono |

Dates and countdowns use `font-variant-numeric: tabular-nums` so the gutter column stays aligned. Text is left-aligned everywhere; nothing is justified, because justified German at 380px produces rivers.

### German compounds

`Mutterschutzfristen`, `Vaterschaftsanerkennung` and `Steuer-Identifikationsnummer` will overflow a 380px column. Set `hyphens: auto` with `lang="de"` on any element containing a German term — the browser needs the language attribute to apply German hyphenation patterns, and getting this wrong is the most common cause of broken layout in bilingual German UI. Wrap German terms in `<span lang="de">` even mid-English-sentence.

### The gloss pattern

One pattern, used identically in answers, item pages and checklists: the German term in `--ink` with a dotted underline, the English gloss immediately after in parentheses in `--ink-2`, first occurrence per screen only.

> Apply for <span lang="de">Elterngeld</span> (parental allowance) at your <span lang="de">Elterngeldstelle</span> (the state office that decides it).

Tap-to-reveal was the alternative and it's worse here: it hides exactly the word the user needs when they are standing at a counter, and it doesn't survive printing. The gloss strings come from `glossary.de-en.yaml`, so the word the retriever matched and the word the user reads are guaranteed to be the same.

## 4. Layout

Mobile-first at 380px, single column, one max-width of 560px on larger screens — this is a phone product used in waiting rooms, and a desktop breakpoint that spreads content into two columns would break the timeline metaphor.

```
┌──────────────────────────────────────┐
│  Week 32 · due 15 Nov                │   header: state, not branding
│  ────────────────────────────────    │
│  ┌────────────────────────────────┐  │
│  │ Do next                        │  │   the only filled card
│  │ 1 Register at the hospital     │  │
│  │ 2 Tell your employer …         │  │
│  └────────────────────────────────┘  │
│                                      │
│  German  Consular                    │   legend, two words
│                                      │
│  4 Oct  │● Start looking for a …     │   gutter │ rail │ content
│         │  done                      │
│         │                            │
│ ━━━━━━━━━━ today · week 32 ━━━━━━━━━ │   the one bold moment
│         │                            │
│ 12 Oct  │● Register at the hospital  │
│         │  in 9 days                 │
│ 15 Nov  │◌ Register the birth        │
│         │  estimated · 1 week after  │
└──────────────────────────────────────┘
```

The 56px date gutter with tabular figures is the single structural decision that makes this feel like a deadline instrument rather than a task list. Dates sit in their own column and align; the eye scans one axis. The rail is a 1px `--rule` line with a filled dot for confirmed dates and a hollow dot for estimated ones.

**Amended 2026-11-24 (ADR-089): the rail is a scale, not a list.** Vertical distance between two
rows encodes the days between their dates — `clamp(0, 10·(√days − 1), 96)` px — so the cluster of
deadlines around the birth compresses and the eleven months to the Indian passport reads as a long
way down. A gap of 28 days or more carries the interval in words in the gutter (`4 months`), which
is what keeps the cap honest: above 96px the distance stops growing, and the label says the number
the compression hides. The root curve, not a straight multiple — a linear scale makes the long tail
a hundred times the short one, which is true and unreadable.

The rail is therefore **one continuous line**, drawn once by `.tl::before`. It was previously drawn
per row, and `.row`'s 22px bottom padding broke it between every pair — invisible while every break
was identical, and the reason the dots would otherwise float in a 96px gap with no rail between
them.

The today band is the only full-bleed element and the only place with a 2px rule. It is what a person looks for first when they open the app, and it answers "where am I" before they read a word. **It is pinned once the reader scrolls past it**
(2026-11-24, ADR-089) — scrolled off the top it answered nothing, which is the one thing it exists
to do.

## 5. Components

**Item row.** Date in the gutter, dot on the rail, title, one metadata line. The metadata line is the whole trust mechanism compressed: `in 9 days · German track · estimated from your due date`. Consular items carry a 3px `--in` left border on the content block.

**Amended 2026-11-24 (ADR-090): the metadata line leads with the window state.** `Open now`, or
`Opens 8 Feb 2027` when it has not opened yet — the year only when it differs from the current one.
Two rows can share a deadline and not share a window (the Mutterschutz and Elternzeit notices both
fall on 12 Apr 2027, opening in October and February respectively), and until this the only thing
distinguishing them was the `.item.current` border: a claim with no provenance, against rule 1.
**Overdue says nothing** — the red chip carries it, and `Open now` beside *was due 3 days ago*
would soften a deadline. **An estimated item names no window date** — that window is itself an
estimate until the birth is recorded.

**States.** Done: `--done` text, dot hollow, no strikethrough (a strikethrough on "Register the birth" reads badly), the metadata line reading `Marked done · …` and no chip. **Done means the reader marked it done, never that time has passed** — it is a profile fact, not a status the engine derives (ADR-072). An item whose deadline has passed without being marked is **overdue**, and shows the red chip; nothing greys itself with age. The control that sets it lives on the item page, never on a row. Current: `--surface` card with a 1px `--de` or `--in` border. Urgent: amber chip with the day count, at deadline − 14. Overdue: red chip reading "was due 3 days ago" — a number, never an exclamation mark. Estimated: hollow dot plus the word, and a dashed rather than solid left border.

**The rail's symbol grammar — and the one reading it does not survive.** Added 2026-11-30, after
the target user read the timeline cold and got it backwards.

| Mark | Code | Means |
| --- | --- | --- |
| Filled teal dot | `.dot` | German office · date **confirmed**, anchored to the due date |
| Hollow dot, teal ring | `.dot.hollow` | German office · date **estimated**, counted from a birth that has not happened |
| Filled violet dot | `.dot.consular` | Indian consulate · confirmed |
| Hollow dot, violet ring | `.dot.consular.hollow` | Indian consulate · estimated |
| Hollow dot, `--done` ring | `.dot.done` | **Done** — the reader ticked it, or the deadline is past |
| 1px teal/violet card border | `.item.current` | The window is **open now**; you can act today |

**`--de` (#5ccbba) carries three meanings at once:** which authority owns the step, whether its
date is certain, and — as a border — whether it is actionable. On the violet ground it reads as
green, and green on a checklist reads as *complete*. The legend explains only the first meaning:
it names the two tracks and says nothing about fill, ring or border.

**What that cost, recorded rather than reasoned about.** Shown `/timeline` for the first time, the
reader took the filled dots for finished steps and asked how a step dated 19 Apr 2027 could already
be done. The fill was saying "this date is certain". Nothing on the screen said so. **No contrast
test can catch this** — every pairing passes AA; the failure is that two true statements share one
colour. Unfixed as of this writing; the grammar is written down here first so any fix is measured
against what the marks actually claim, not against what the stylesheet does.

**Source chip.** `BEEG §7(1)` in Plex Mono, followed by `checked 12 Aug 2026` in `--ink-3`, the whole thing a link to the official page. Loud rather than quiet: your survey found a respondent who trusts only official sources, so the citation is not an afterthought to be revealed on tap, it is the reason the answer is believable. One chip per claim, inline at the end of the sentence it supports.

**Answer card.** White surface, no border. Answer text, then the source chips, then a jurisdiction line (`This applies in Hessen`), then the short disclaimer. Deflection and refusal cards are visually distinct but not alarming: a `--rule` left border, `--ink-2` body, no colour. A medical deflection styled in red would make an anxious person feel they'd done something wrong.

**Wait state.** A three-line skeleton at the answer's position with the text "Checking the official sources". Not streaming: your own rule says nothing renders without a validated citation, and streaming means rendering unvalidated text. A three-second honest wait that ends in a cited answer is better for this product than a fast wait that ends in a retraction.

**Print.** Checklists print. `@media print`: drop the chrome, keep the source chips and as-of dates, expand link URLs after the link text, force the German term and its gloss onto the same line. Someone will hand this to a clerk.

## 6. Motion

**The brochure may move. The instrument may not.** (Amended 2026-11-18, ADR-086.)

Motion is permitted on `/` before any due date has been entered. `/` is the only screen in the
product whose job is *"this is for me"* rather than *"this is accurate"*: nothing on it is counted
from a due date, nothing on it cites a statute, and nobody acts on it. Warmth and a cartoon
register are allowed there, and stop at the CTA.

Everywhere else the original rule stands unchanged. `/timeline`, `/item/[id]`, `/birth`, `/ask` and
`/share/[token]` have **one** transition: the birth-date diff on F2b, where the dates that changed
animate from old value to new over 400ms. That interaction is the product proving it works, so it
earns the motion budget. Nothing else moves.

**`position: sticky` is layout, not motion.** Noted 2026-11-24 (ADR-089), and this is a pointer
rather than a widening of the fence: the today band on `/timeline` is pinned, which involves no
transition and no animation, and never starts on its own initiative — the same test this section
already applies below. Nothing else on the instrument is pinned, and the no-route-transitions rule
is untouched.

**Control feedback is not motion.** Amended 2026-11-18. A button answering the pointer or the
thumb that is on it — hover, pressed, focus — within 160ms is feedback, not decoration: it never
starts on its own initiative, and its absence is a defect rather than restraint. Hover rules sit
behind `@media (hover: hover)`, because on a touch screen `:hover` sticks after the tap and leaves
the last control pressed. There are still **no route transitions anywhere**.

`prefers-reduced-motion` replaces the diff with a static before/after, collapses the landing
sequence to its held final frame, and removes the control feedback above with it.

This is a fence, not a repeal, and it is enforced rather than trusted: every animated selector for
the landing is scoped under `.landing`, and `tests/ui/landing.test.ts` fails if one escapes — the
fence is otherwise one `className` away from leaking onto the screen a frightened person reads for
a date.

## 7. Voice

Sentence case everywhere, no title case, no all-caps labels. Buttons name their effect: "Save the birth date", not "Submit". The same action keeps its name across screens.

Never soften a deadline and never dramatise one. "Applications more than three months after the birth lose whole months of payment" is the right register; "Don't miss out!" and "URGENT" are both wrong.

Empty and error states give direction, not mood. No answer found: "We couldn't find this in the official sources we cover. The <span lang="de">Elterngeldstelle</span> answers this by phone." Offline: "Your timeline is saved on this phone and still works. Questions need a connection."
