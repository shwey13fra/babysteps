# Boundary screen, reframed — proposal, 2026-12-01

**Status: APPROVED AND BUILT, 2026-12-01.** Supersedes the disclosure in
`2026-12-01-boundary-disclosure.md`, which was never committed.

## What the human said

The drop-down "still looks tacky", and the screen contradicts itself: the heading says
*What it does not do*, the last line says *It gives you…*.

## Diagnosis

1. **The heading only frames half the content.** Three negatives, then a positive the heading
   never announced. The reader has to re-parse the screen at the last line.
2. **The drop-down hides the screen's only job.** A whole screen exists to show the boundary; a
   closed box on it is a screen with nothing on it.
3. **Four centred paragraphs of equal weight** read as a wall, which is why it felt cluttered in the
   first place.

## Proposal — one heading that covers both halves, two short lists, no drop-down

**Heading:** "Where it stops"

**Group 1 — label "It gives you"** (accent marker)
- Every deadline, with its date
- The rule behind it, with the official source
- The office that decides

**Group 2 — label "You and the office do"** (muted marker)
- Fill in and send the forms
- Contact the office
- Decide what you are entitled to, and how much

Why this is better:

- The heading frames both lists, so nothing contradicts it.
- The two groups pair up line by line, so it reads as one boundary, not a list of disclaimers.
- Nine short lines are scannable at 380px. The current version is four sentences of 8 to 17 words.
- Rule 13 is still met: "decide what you are entitled to" belongs to the office, and this
  screen never assesses anything.
- §7 voice: no "!", no reassurance, and the markers are neutral, not a red ✕ (the screen
  describes the product; it is not a warning).

## Layout

- Left-aligned lists inside the existing glass sheet. The heading stays centred like the other two
  screens.
- Each group is a small uppercase label, then a `<ul>` with a 6px dot marker: `--accent` for group 1,
  `--ink-3` for group 2. A hairline `--rule` divider between groups. No borders, no box, no click.
- Static. Nothing moves, so the motion fence is untouched.

## Files

| File | Change |
| --- | --- |
| `lib/ui/landing.ts` | `disclosure` replaced by `groups: { label, lines }[] \| null`; boundary copy as above |
| `app/landing-sequence.tsx` | Renders groups as labelled `<ul>`s; `<details>` removed |
| `app/globals.css` | `.l-disclosure` rules replaced by `.l-groups` (label, list, marker, divider) |
| `tests/ui/landing.test.ts` | Boundary test: two groups, three lines each, the office decides entitlement; CONTROLs that it fails when a group is dropped or the entitlement line moves to "It gives you" |

## Alternatives considered

- **Keep the drop-down, restyle it.** Fixes the look, not the contradiction or the hidden content.
- **Heading "What it does, and what it doesn't".** Accurate but long, and still leads with the negative.
- **A two-column table.** Too tight at 380px. Stacked groups give the same pairing.
