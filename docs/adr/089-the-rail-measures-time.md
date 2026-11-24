# ADR-089 — The rail measures time

**Context.** `/timeline` rendered twelve rows a uniform 22px apart, so three weeks before the birth
and eleven months to the Indian passport looked identical: dates exact, shape of the year invisible.

**Decision.** Vertical distance encodes elapsed days — `clamp(0, 10·(√days − 1), 96)` px above each
row, measured per rail — plus an interval label (`4 months`) in the gutter at 28 days or more. Root
curve, because linear makes the tail a hundred times the head: true and unreadable. The cap stops a
gap becoming blank paper; the label carries the number the cap hides. The today band becomes sticky.

**Alternatives.** Month eyebrows: up to ten dividers for twelve rows, and a second answer to the
question spacing already answers. A large week numeral: §1 allows one bold moment and the band owns it.

**Consequence.** The rail had to become one line — `.rail` sits in `.row`, whose 22px bottom padding
already broke it between every pair, invisible only while every break was identical. Now drawn once
by `.tl::before`. Sticky is **layout, not motion** under ADR-086: no transition, never self-starting.

**Correction, same day.** Sticky broke WCAG 2.2 AA 2.4.11: focus scrolled to the top landed under
the band — measured, **4 of 12 links obscured, two fully hidden**. `scroll-padding-top: 38px` on
`html` returns it to **0 of 12**, pinned by a test computing the band height from the stylesheet.
