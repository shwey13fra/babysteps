# Question screen, trimmed — proposal, 2026-12-01

**Status: APPROVED AND BUILT, 2026-12-01.**

## Ask

Screen 3 of the landing ("When is the baby due?") has too much text: two sentences, 27 words,
wrapping to three lines.

## What each sentence is doing

| Sentence | Job | Already said elsewhere? |
| --- | --- | --- |
| "That is the first of seven questions." | Sets expectation of length | Yes: the button says "Answer the **seven** questions", and screen 1 says "About two minutes." |
| "Every date is counted from it." | Why this question matters | No, this is the one thing only this screen says |
| "When the baby arrives you tell us the real date, and the dates move with it." | Removes the worry "what if I get it wrong / the baby is early" | No, but it can be half the length |

## Proposal

One line, 11 words:

> **Every date counts from it, and moves when the baby arrives.**

- Drops the "seven questions" count, which the button already says right below it.
- Keeps both ideas that matter: this date drives everything, and it is not final.
- Fits on one line at desktop width and two at 380px, down from three.

## Alternative considered

- **"Question 1 of 7" as a small label above the heading.** It is clear, but it repeats the button,
  and it implies the question is answered on this screen. It is not: the button hands off to
  `/intake` (ruled 2026-11-18).

## Files

| File | Change |
| --- | --- |
| `lib/ui/landing.ts` | Screen 3 `body` becomes the one line above |
| `tests/ui/landing.test.ts` | Assert screen 3 has one body line that names both ideas (counts from it, moves on arrival); CONTROL that it fails if the "moves" half is dropped |
