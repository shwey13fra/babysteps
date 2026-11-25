# ADR-092 — One scheme, and the light one went

**Date:** 2026-11-25 · **Status:** accepted · **Phase 7**

## Context

ADR-091 made `/` a deep violet scene in *every* scheme. The rest of the product stayed on §2's cool
paper, so a reader crossed from a dark hero straight into a pale grey form at the first tap — which
is what the human screenshotted on `/intake`. Keeping both schemes could not fix it: the brochure is
dark even when the device asks for light, so the clash was permanent for light-mode users.

## Decision

**One scheme, violet, product-wide.** `:root` carries it, `color-scheme: dark` declares it, and the
`prefers-color-scheme` block is deleted. The neutrals are re-grounded from cool-teal-black to violet;
**the semantic hues are not touched** — `--de` stays the German teal, `--in` the consular violet,
`--warn` amber, `--stop` red, `--accent` periwinkle. A violet *ground* is not a violet *accent*, so
the dual-track differentiator survives a violet page.

Decoration does not follow the palette: the bloom, glass and grain stay on `/`. The instrument routes
get the colours and keep flat surfaces, the 56px gutter and hairline rules.

## Alternatives

**Keep both schemes, re-grounded.** Rejected: the brochure is dark in both, so light mode would still
clash with its own landing.

**Give the brochure a light variant.** Rejected by the human, who had just approved the dark one.

## Consequence

**A reader whose device asks for light gets the dark product anyway.** That is a real preference
overridden and it is the price of one ground. §2b now carries that sentence instead of a table.

The worst pairing is 5.80:1 against the old set's 5.91; `--ink-3` moved to `#A5A0C4` because the
first candidate failed the brochure's glass bound at 4.10:1. `--in-soft` is now violet on violet at
1.31 against `--surface`, so the consular chip leans harder on its border and label than it did.

Two gates replaced two that lost their subject: the stylesheet must declare no `prefers-color-scheme`
block, and `.landing` must restate no palette token. Both have controls. 35 tests went with the
second scheme and every one was a duplicate of a surviving assertion.
