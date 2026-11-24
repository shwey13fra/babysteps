# ADR-090 — The row says whether you can act yet

**Context.** A human asked why two rows were in boxes. The box is `.item.current` (§5) and means
*the window is open*. Two rows can share a deadline and not share a window — the Mutterschutz and
Elternzeit notices both fall on 12 Apr 2027, opening in October and February. Their metadata lines
were identical, so only a border distinguished them: a claim with no provenance, against rule 1.

**Decision.** The metadata line leads with the window state — `Open now` for `current` and
`urgent`, `Opens 8 Feb 2027` for `upcoming`, the year shown only when it differs from this one,
following the gutter's convention.

**Alternatives.** Label only boxed rows: explains the box, leaves "why is this one *not* boxed"
unanswered — the half actually asked about. A tooltip: hides the fact behind an interaction.

**Consequence.** Two silences. **Overdue says nothing** — §5 gives it the red chip, and `Open now`
beside *was due 3 days ago* would soften a deadline (§7). **An estimated item names no window
date** — that window is computed from the due date until the birth is recorded, so a day would
assert false precision; `counted from the birth` already says it cannot be open. Measured at 380px:
four rows go from one line to two, all twelve now wrap to two, no horizontal overflow.
