# Violet-glass theme — adoption proposal

**Date:** 2026-11-25 · **Status:** proposed, awaiting ruling · **Phase 7**

The human supplied a reference component (`AssistantWall`, Louis Studios, via 21st.dev): a
staggered wall of frosted-glass cards over a violet bloom, auto-advancing every 10s with vertical
motion blur, each card carrying an avatar sphere, an assistant message, a hairline input row and a
mic button. Palette: `background #0d062d`, `glow #ff6fff`, `haze #aa23de`, `glass #7f70a7`,
`accent #1d004e`, `text #f1ebf6`. The ask: *"here is the theme, colour palette and how the app
should look like — use it accordingly for our product."*

Nothing has been built. This document is what there is to approve.

## 1. What the supplied setup instructions assume, and what is actually here

The paste assumes a shadcn + Tailwind project and a `/components/ui` folder. None of the three
exists in this repo, and that is a deliberate state, not a gap:

- `package.json` has no `tailwindcss`, no `class-variance-authority`, no shadcn registry. Styling
  is `app/globals.css` — 1,967 lines of commented tokens traceable to `docs/design-system.md`.
- There is no `components/` directory. Components live beside their route (`app/landing-art.tsx`)
  and pure view logic in `lib/ui/`.
- CLAUDE.md rule 5 lists the dependencies that may be added without asking. Tailwind and shadcn
  are not on it.

**This does not block the look.** `assistant-wall.tsx` itself uses zero Tailwind classes — it is
pure React with inline styles and SVG. Only the throwaway `demo.tsx` uses utilities. So the visual
language is reachable without adding Tailwind, shadcn, or a new dependency of any kind. The
component would live at `app/landing-wall.tsx` by this repo's own convention, not `/components/ui`.

The CSP permits it as written: `img-src 'self' data: blob:` covers the canvas-generated noise tile,
and `style-src` already carries `unsafe-inline` for React's `style` prop (`next.config.ts:60-68`).

## 2. Five collisions with decisions already taken under measurement

### 2.1 The palette's violet is already a semantic colour — it means "consular"

`--in #4A3D8F` is the Indian-consular track; `--de #0B6B60` is the German track.
`design-system.md §2` calls that split *the product's differentiator*, legible at a glance.
`--accent #2D4EA8` was then placed **26° off the consular violet** (hue 224 against 250) precisely
so that "this button is pressable" and "this deadline belongs to the consulate" never read as the
same colour (`app/globals.css:40-52`, ruled 2026-11-18).

A violet-magenta chrome collapses that. If everything is violet, violet stops being a signal. Any
adoption wider than the brochure has to answer: **what are the two track colours in the new
world?** — and the answer must survive `--in` and `--de` sitting on the same timeline row.

### 2.2 Contrast here is positional, so the existing harness cannot see it

`tests/ui/contrast.test.ts` computes all 21 pairings **from the hexes in `app/globals.css`**, in
both schemes, after §2 carried a false AA claim for three weeks (ADR-073, ADR-087). The frosted
card has no background hex: it is seven stacked gradients whose sampled colour depends on where
the card currently sits on screen — the component rewrites `backgroundPosition` every frame, by
design.

On the glass base the supplied text colour is comfortable (`#f1ebf6` on the mixed base, roughly
10:1). The exposure is the component's own near-white bloom ellipse (`gLight`, upper right): fixed
near-white type crossing it approaches 1:1. On the reference frame no text sits there. With German
compounds at 320px and our longer strings, that is not guaranteed.

**Consequence:** glass text cannot be certified by the stylesheet test. It needs an axe-core
measurement on the rendered page, at the narrowest breakpoint, before it ships — the same method
that caught the two greys.

### 2.3 The motion fence exists, and this component walks around its enforcement

ADR-086: *the brochure may move, the instrument may not.* Motion is permitted on `/` before any
due date is entered, and nowhere else. A 10-second auto-advance with motion blur is **admissible
on `/` and inadmissible on `/timeline`, `/item/[id]`, `/birth`, `/ask`, `/share/[token]`.**

But the fence is enforced by `tests/ui/landing.test.ts`, which asserts every animated **CSS
selector** is scoped under `.landing`. This component animates from `requestAnimationFrame` into
inline `transform`, so the fence's enforcement mechanism does not see it at all. Per CLAUDE.md
rule 16, adopting it means extending the fence to JS-driven motion in the same commit, with a
control that turns red — otherwise the gate reports a safety it no longer checks. That would be
the fourth such gate; three have already been caught on their way to failing open.

### 2.4 The card furniture promises a product we are not allowed to be, and are not

The mic button, the "Start typing or speaking…" input row and the chat-style assistant messages
read as a conversational advisor. Two problems:

- **There is no voice input anywhere in this product.** A mic button is an affordance for a
  feature that does not exist.
- **CLAUDE.md rule 13 / legal pack §3 (RDG, StBerG):** never state, predict or imply this user's
  entitlement, eligibility, amount or outcome. Assistant-voiced cards on the hero are read as a
  sample of what the product will tell you. Any card saying "your Elterngeld is approved" or
  naming an amount is an individual case assessment on the brochure — the exact line the legal
  pack draws. If the card wall ships, every card is a **rule statement plus the authority that
  decides**, in the product's existing voice (design-system.md §1: the interface never sounds
  relieved or worried on the user's behalf).

### 2.5 Load budget

PRD M1 — under-2s load, measured on a real phone on mobile data — was earned partly by keeping `/`
a Server Component with one client island (`app/page.tsx:14-17`). This component runs an rAF loop
over 10–20 live cards, each with seven stacked gradients and **an SVG `feGaussianBlur` per card**.
SVG blur filters are the expensive path on a mid-range Android. Measurable, possibly fine — but
measured before it ships, not after.

## 3. Three options

**A — Brochure skin (recommended).** Take the violet bloom backdrop, the frosted glass, the rim
light and the grain, and apply them to `/` (and `/how-it-works`, which makes no dated claims).
Palette added as `--bloom-*` tokens used only inside `.landing`. The instrument routes are not
touched. The glass look lands where ADR-086 already permits motion and where nothing cites a
statute. One session. Reversible by deleting one CSS section.

**B — Product-wide re-theme.** Replace the token set with the violet world across all seven
routes, in both schemes. Requires: two new track hues that stay distinguishable from each other
and from the chrome; all 21 pairings recomputed; an axe-core pass on the glass surfaces at 320px;
a new ADR superseding 073 and 087; `/intake` — the one flow verified end to end on a device — put
back through device verification. This re-opens decisions made with better information than a
re-theme pass has, which is the argument that narrowed the same ask on 2026-11-18. Multi-session,
and §2.1 is the open question it has to answer first.

**C — A now, B as a measured proposal after.** Build A, look at it on a real phone, and decide B
against something real rather than against a reference frame from another product.

**Recommendation: C.** A is cheap, reversible, and lands the look on the only screen whose job is
*"this is for me"* rather than *"this is accurate"*. It also produces the evidence B needs.

## 4. Open questions for the human

1. Scope: A, B, or C.
2. The card wall itself — the staggered chat cards, the avatar sphere, the mic row — or only the
   visual language (bloom, glass, rim light, grain) applied to the landing sequence we already
   have (the stork, the wordmark, the three screens)?
