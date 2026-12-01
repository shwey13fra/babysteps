# Boundary screen as a disclosure — proposal, 2026-12-01

**Status: SUPERSEDED, 2026-12-01** by `2026-12-01-boundary-screen-reframe.md`. Built, reviewed in
the browser, and rejected the same day: it still read as clumsy, and it hid the screen's only
content while leaving the heading/takeaway contradiction in place. Kept as the record of why.

## Ask

The human, on screen 2 of the landing ("What it does not do"): put the four lines in a drop-down
that opens on click, for a cleaner screen.

## Tension, stated once

The landing spec (2026-11-17 §2) gave the boundary its own screen precisely so it would be *read*,
not skimmed. A collapsed block is opened by a minority of readers. The legal pack does not require
this text here (the disclaimer obligation is footer + answer cards, §4 and checklist), so hiding it
is permitted — the cost is design intent, not compliance.

## Proposal

- Native `<details>` / `<summary>`: keyboard and screen-reader support for free, no JS, no new
  dependency, works during the six-second sequence without touching the timing table.
- `<h1>` "What it does not do" stays. Under it, the summary control: **"Show the three things"**
  with a chevron that rotates on open. 44px tall minimum, full width, left-aligned text.
- Inside: the three "It does not…" lines.
- The fourth line — *"It gives you the rule, the date, and the office that decides — and then you
  go to them."* — stays **visible** below the disclosure, so a reader who never opens it still
  leaves with the boundary's point.
- Closed by default.

## Files

| File | Change |
| --- | --- |
| `lib/ui/landing.ts` | `LandingScreen` gains optional `disclosure: { summary, lines }`; boundary screen moves its three lines there |
| `app/landing-sequence.tsx` | Renders `<details>` when `current.disclosure` is set |
| `app/globals.css` | `.l-disclosure` styles: summary row, chevron, open state, focus ring |
| `tests/ui/landing.test.ts` | Boundary test reads the three lines from `disclosure.lines`; new test that the takeaway line stays in `body`; CONTROL that the test fails if a line is moved out |

## Edge cases

- `prefers-reduced-motion`: chevron does not animate.
- Back then Next: the disclosure re-mounts closed (a new screen, not a remembered state).
- Chevron is inline SVG in existing tokens — no emoji, no new colour (existing art tests).
