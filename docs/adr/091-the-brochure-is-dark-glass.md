# ADR-091 — The brochure is dark glass

**Date:** 2026-11-25 · **Status:** accepted · **Phase 7**

## Context

The human supplied a reference component — a wall of frosted-glass cards over a violet bloom — as
"the theme, colour palette and how the app should look". Three things stood against adopting it
wholesale: `--in` is already the consular track, so a violet chrome would stop violet meaning
anything; frosted glass makes text contrast *positional*, which `tests/ui/contrast.test.ts` cannot
see; and the component's mic row and assistant-voiced cards imply individual advice (rule 13).

## Decision

**The visual language only, on `/` only, and nothing that moves.** The bloom, the glass, the rim
light and the grain are CSS — gradients, `backdrop-filter`, an inset `box-shadow`, one inline-SVG
`feTurbulence`. No card wall, no mic, no JavaScript, no new dependency.

Three properties make it safe. `/` already permits warmth under ADR-086. The brochure runs the
**measured §2b dark set in both schemes**, so no text colour is invented. And the sheet is **dark**
glass at `--glass-a: 0.94` with all landing type on it, which replaces a positional ground with two
bounding hexes a test can compute.

## Alternatives

**Product-wide re-theme.** Rejected for now: it must first answer what the two track colours are in
a violet world, and it puts `/intake` back into regression risk for a visual preference.

**A lighter, more literal frost.** Rejected under measurement: at `--glass-a: 0.88` the worst case
puts `--ink-3` at 3.40:1, below AA.

## Consequence

§2c, eight tokens, scheme-independent and checked not to be redeclared in the dark block. Three of
them exist because **marks drawn on artwork are not text and must not use text tokens**: `--cloth`
(`--paper` rendered the sling as a black cone), `--art-ink` (`--ink` inverted and left the stork
with no eye, 1.05:1 on its white head) and `--art-skin` (`--warn-soft` made the baby's face a dark
brown oval). The face also takes an `--art-ink` outline, because no light fill clears 3:1 against
the quilt — white reaches 2.22:1. Three `:has()` rules reach outside
`.landing` for the body, shell and footer grounds. The floor is load-bearing: dropping it 0.04
turns the contrast suite red with the pairing and the number.
