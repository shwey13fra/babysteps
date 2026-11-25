// Every colour pairing the design system claims, computed from the stylesheet.
//
// WHY THIS EXISTS. design-system.md §2 carried the sentence "Every text-on-fill
// pairing above clears WCAG AA at body size" for three weeks while it was
// false: --ink-3 was at 3.13:1 and --done at 2.35:1 against --paper. It was a
// claim, written down, that nothing checked. ADR-073 fixed the two values and
// recorded the lesson; it did not add a test, so the same sentence was still
// unguarded on 2026-11-18 when a whole second colour scheme was added under it.
//
// So the ratios are not asserted here, they are COMPUTED — from the tokens as
// they actually appear in app/globals.css, in both schemes. If anyone changes a
// hex, this goes red with the pairing and the number.
//
// CLAUDE.md rule 16: the arithmetic is itself checked against known fixed
// points (black on white is 21:1, a colour on itself is 1:1), and the parser is
// checked against the possibility that it quietly found nothing — a loop over
// an empty list passes every assertion in it.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const CSS = readFileSync("app/globals.css", "utf8");
// The landing's drawings. Read here because §2c's art tokens are a pairing
// between a fill and the shape it is drawn ON, and the shape is in the TSX.
const ART = readFileSync("app/landing-art.tsx", "utf8");

// --- WCAG 2.1 relative luminance -------------------------------------------

function channels(hex: string): [number, number, number] {
  const s = hex.replace("#", "").trim();
  const n = s.length === 3 ? s.split("").map((c) => c + c).join("") : s;
  if (!/^[0-9a-f]{6}$/i.test(n)) throw new Error(`not a hex colour: ${hex}`);
  return [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16)) as [number, number, number];
}

function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (hi + 0.05) / (lo + 0.05);
}

// --- the tokens, as the stylesheet actually declares them -------------------

function tokensIn(block: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of block.matchAll(/(--[a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{3,8})\s*;/g)) {
    out[m[1].slice(2)] = m[2];
  }
  return out;
}

/** The one `:root { … }`. ADR-092: there is no second scheme to read. */
function rootBlock(css: string): string {
  const at = css.indexOf(":root {");
  const end = css.indexOf("\n}", at);
  return css.slice(at, end);
}

const T = tokensIn(rootBlock(CSS));

/** Every token that is ever set as text colour on a page ground. */
const TEXT = ["ink", "ink-2", "ink-3", "done", "de", "in", "warn", "stop"] as const;
/** §5: a chip is a colour on its own soft fill. */
const CHIPS = [
  ["warn", "warn-soft"],
  ["stop", "stop-soft"],
  ["de", "de-soft"],
  ["in", "in-soft"],
] as const;

// --- the arithmetic is right before it is trusted ---------------------------

describe("CONTROL: the ratio function itself", () => {
  it("puts black on white at 21:1", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 2);
  });

  it("puts a colour on itself at 1:1", () => {
    expect(contrast("#4c5f68", "#4c5f68")).toBeCloseTo(1, 6);
  });

  it("reproduces the two failures ADR-073 measured with axe-core", () => {
    // The values as they were BEFORE the fix. If this method disagreed with
    // the browser's, these would not come out at the recorded numbers.
    expect(contrast("#7b8f96", "#f4f7f7")).toBeCloseTo(3.13, 1);
    expect(contrast("#93a6ab", "#f4f7f7")).toBeCloseTo(2.35, 1);
  });

  it("rejects something that is not a colour", () => {
    expect(() => luminance("#zzz")).toThrow();
  });
});

describe("CONTROL: the parser found the tokens", () => {
  it("reads a full set", () => {
    // A loop over an empty list passes every assertion inside it.
    expect(Object.keys(tokensIn(rootBlock(CSS))).length).toBeGreaterThanOrEqual(15);
  });

  it("reads a ground and an ink that are actually opposed", () => {
    // Replaces "the two schemes differ", which had no subject after ADR-092.
    // The guard it was really providing was that the parser had not returned
    // the same string for everything, so that is what this asserts.
    expect(T.paper).not.toBe(T.ink);
    expect(luminance(T.ink)).toBeGreaterThan(luminance(T.paper) + 0.5);
  });

  it("covers every token the pairings below name", () => {
    for (const name of [...TEXT, "paper", "surface", "on-de", "accent", "on-accent", ...CHIPS.flat()]) {
      expect(T[name], `--${name} missing from :root`).toMatch(/^#[0-9a-fA-F]{3,8}$/);
      expect(T[name], `--${name} missing from the dark scheme`).toMatch(/^#[0-9a-fA-F]{3,8}$/);
    }
  });
});

// --- the claim in design-system.md §2 ---------------------------------------

describe("the one scheme clears WCAG AA at body size", () => {
  const scheme = "the violet set";
  const t = T;
  it.each(TEXT)(`--%s reads on both grounds`, (name) => {
    for (const ground of ["paper", "surface"] as const) {
      const r = contrast(t[name], t[ground]);
      expect(r, `--${name} on --${ground} in ${scheme} is ${r.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(CHIPS)("--%s reads on --%s", (fg, bg) => {
    const r = contrast(t[fg], t[bg]);
    expect(r, `--${fg} on --${bg} in ${scheme} is ${r.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
  });

  it("reads the label on the accent, which every button in the product uses", () => {
    const r = contrast(t["on-accent"], t.accent);
    expect(r, `--on-accent on --accent in ${scheme} is ${r.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
  });

  it("reads the accent as a link colour on every ground it appears on", () => {
    for (const ground of ["paper", "surface", "in-soft"] as const) {
      const r = contrast(t.accent, t[ground]);
      expect(r, `--accent on --${ground} in ${scheme} is ${r.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("keeps the action colour visibly apart from both track colours", () => {
    // The whole reason --accent exists. If it drifted onto --in, a violet
    // button would sit on a timeline where violet already means "consular".
    const h = (x: string) => {
      const [r, g, b] = channels(x).map((v) => v / 255);
      const mx = Math.max(r, g, b);
      const mn = Math.min(r, g, b);
      const d = mx - mn;
      if (!d) return 0;
      const raw = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      return ((raw * 60) + 360) % 360;
    };
    const gap = Math.abs(h(t.accent) - h(t.in));
    expect(gap, `${scheme}: --accent is only ${gap.toFixed(0)}deg from --in`).toBeGreaterThanOrEqual(15);
  });

  it("reads the text the landing puts on the violet sky", () => {
    // A THIRD ground, added 2026-11-18. The landing blends its content into
    // --in-soft instead of standing it on a white card, so every token placed
    // there needs checking against it — and one of them failed when it was.
    for (const name of ["ink", "ink-2", "in"] as const) {
      const r = contrast(t[name], t["in-soft"]);
      expect(r, `--${name} on --in-soft in ${scheme} is ${r.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("reads the primary button's own label", () => {
    // The pairing a dark scheme cannot inherit: in dark, --de is a light teal
    // and the white that was hard-coded here would read at about 1.4:1.
    const r = contrast(t["on-de"], t.de);
    expect(r, `--on-de on --de in ${scheme} is ${r.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps --done within one step of --ink-3, so colour never marks a done row", () => {
    // ADR-072. The hollow dot and the dropped chip carry that meaning; if
    // --done drifted away from --ink-3 it would start carrying it alone.
    const gap = Math.abs(luminance(t.done) - luminance(t["ink-3"]));
    expect(gap, `${scheme}: --done and --ink-3 differ by ${gap.toFixed(4)} in luminance`).toBeLessThan(0.05);
  });
});

describe("the fine print may not use --ink-3 on the violet sky", () => {
  it("is why .l-fine is --ink-2", () => {
    // THE ORIGINAL REASON IS GONE AND THE RULE SURVIVES IT, which is worth
    // saying rather than quietly re-pointing the assertion. The fine print
    // used to sit on --in-soft, where --ink-3 measured 4.03:1 and failed. The
    // landing has no --in-soft ground any more (ADR-091 put a bloom there) and
    // --ink-3 has since moved, so that sentence no longer describes anything.
    //
    // What replaces it is the live constraint: on the sheet's worst-case
    // ground, --ink-3 is the thinnest pairing in the product and --ink-2 has
    // room. The fine print is the one line on this screen a reader must
    // actually take in, so it keeps the token with margin.
    const ground = glassOver(T["bloom-glow"]);
    const fineMargin = contrast(T["ink-2"], ground) - 4.5;
    const metaMargin = contrast(T["ink-3"], ground) - 4.5;
    expect(metaMargin).toBeGreaterThanOrEqual(0);
    expect(fineMargin).toBeGreaterThan(metaMargin * 2);
    const section = CSS.slice(CSS.indexOf("Phase 7 stage H"));
    const fine = /(?:^|\})\s*\.l-fine\s*\{([^}]*)\}/m.exec(section);
    expect(fine?.[1]).toMatch(/color:\s*var\(--ink-2\)/);
  });

  it("CONTROL: notices --ink-3 coming back to that rule", () => {
    const section = CSS.slice(CSS.indexOf("Phase 7 stage H"));
    const fine = /(?:^|\})\s*\.l-fine\s*\{([^}]*)\}/m.exec(section);
    expect(fine, ".l-fine rule not found").not.toBeNull();
    const regressedBody = fine![1].replace("var(--ink-2)", "var(--ink-3)");
    expect(regressedBody).not.toBe(fine![1]);
    expect(regressedBody).not.toMatch(/color:\s*var\(--ink-2\)/);
  });
});

// --- §2c: the brochure, where the ground is glass over a gradient ----------
//
// ADR-091. Frosted glass makes text contrast POSITIONAL: the ground under the
// sheet is wherever the sheet happens to sit over the bloom, and a stylesheet
// test cannot see a position. Everything above this line works because a
// ground is one hex.
//
// So the design removes the positional part rather than measuring around it.
// The sheet is DARK glass with an opacity floor, and all landing type sits on
// it, so the ground is bounded by two composites: the sheet over the deepest
// point of the bloom, and the sheet over its brightest (--bloom-glow at full
// strength). Both are single hexes, both are computed here from the stylesheet
// — the alphas included — and the worse of the two is what has to clear AA.

/** src-over compositing of an opaque layer at `a` onto an opaque backdrop. */
function over(src: string, a: number, backdrop: string): string {
  const s = channels(src);
  const b = channels(backdrop);
  const mix = b.map((v, i) => Math.round(a * s[i] + (1 - a) * v));
  return "#" + mix.map((v) => v.toString(16).padStart(2, "0")).join("");
}

/** The body of the `.l-sheet` rule, which is where the glass is declared. */
function sheetRule(): string {
  const section = CSS.slice(CSS.indexOf("Phase 7 stage H"));
  const m = /(?:^|\})\s*\.l-sheet\s*\{([^}]*)\}/m.exec(section);
  if (!m) throw new Error(".l-sheet rule not found in the landing section");
  return m[1];
}

/**
 * The strongest alpha any `rgb(r g b / N%)` layer of that colour is given.
 *
 * The STRONGEST, because every layer above the base is lighter than the base:
 * more of it means a lighter ground, which is the worse direction for light
 * text. Reading these out of the stylesheet rather than restating them is what
 * makes the bound follow the design instead of a comment about the design.
 */
function maxLayerAlpha(body: string, rgb: string): number {
  const found = [...body.matchAll(new RegExp(`rgb\\(${rgb} / (\\d+)%\\)`, "g"))].map(
    (m) => Number(m[1]) / 100,
  );
  if (!found.length) throw new Error(`.l-sheet declares no rgb(${rgb} / N%) layer`);
  return Math.max(...found);
}

const GLASS_A = Number(/--glass-a:\s*([\d.]+)/.exec(CSS)?.[1]);
const TINT_A = maxLayerAlpha(sheetRule(), "127 112 167");
const LIGHT_A = maxLayerAlpha(sheetRule(), "255 228 250");

/** The sheet's own stack, composited down onto whatever is behind it. */
function glassOver(backdrop: string, alpha = GLASS_A): string {
  return over("#ffe4fa", LIGHT_A, over("#7f70a7", TINT_A, over("#0d062d", alpha, backdrop)));
}

/** The two grounds the brochure's type can ever actually have. */
const BROCHURE_GROUNDS = () => [
  ["the deep ground", glassOver(T["bloom-base"])],
  ["the full glow", glassOver(T["bloom-glow"])],
];

describe("CONTROL: the glass arithmetic and the values it reads", () => {
  it("reads the floor and both layer alphas out of the stylesheet", () => {
    expect(GLASS_A, "--glass-a is not declared as a number").toBeGreaterThan(0);
    expect(GLASS_A).toBeLessThanOrEqual(1);
    expect(TINT_A).toBeGreaterThan(0);
    expect(LIGHT_A).toBeGreaterThan(0);
  });

  it("composites the two trivial cases correctly", () => {
    expect(over("#ffffff", 1, "#000000")).toBe("#ffffff");
    expect(over("#ffffff", 0, "#000000")).toBe("#000000");
  });

  it("finds the brochure tokens it is about to use", () => {
    for (const name of ["bloom-base", "bloom-glow", "cloth"] as const) {
      expect(T[name], `--${name} missing from :root`).toMatch(/^#[0-9a-fA-F]{6}$/);
    }
  });

  it("produces a ground darker than the glow it is laid over", () => {
    // Guards the direction of the composite. If `over` had its arguments the
    // wrong way round, every assertion below would pass on a near-black
    // ground and prove nothing.
    expect(luminance(glassOver(T["bloom-glow"]))).toBeLessThan(
      luminance(T["bloom-glow"]) / 4,
    );
  });
});

describe("§2c: the brochure's type clears AA on the glass, wherever it sits", () => {
  // 13px metadata included: --ink-3 is restricted to it, and 13px is not
  // "large text" under WCAG, so it owes the full 4.5 like everything else.
  it.each(["ink", "ink-2", "ink-3"] as const)("--%s reads on both bounds", (name) => {
    for (const [where, ground] of BROCHURE_GROUNDS()) {
      const r = contrast(T[name], ground);
      expect(r, `--${name} over ${where} (${ground}) is ${r.toFixed(2)}:1`).toBeGreaterThanOrEqual(
        4.5,
      );
    }
  });

  it("reads the footer, which sits on the bloom rather than on the glass", () => {
    // The disclaimer is required on every route, so it is the one piece of
    // landing text outside the sheet. Its ground is the bloom's own bottom.
    for (const name of ["ink-3", "accent"] as const) {
      const r = contrast(T[name], "#090320");
      expect(r, `--${name} on the brochure footer ground is ${r.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("keeps the marks on the white artwork visible", () => {
    // The stork's body and head are #FFFFFF in EVERY scheme, so a mark on top
    // of them cannot use a text token — a text token inverts, and this one
    // did: the eye was var(--ink) and went near-white on white.
    const WHITE = "#ffffff";
    expect(contrast(T["art-ink"], WHITE)).toBeGreaterThanOrEqual(4.5);
    // The baby's eyes and mouth, which sit on its face rather than on the body.
    expect(contrast(T["art-ink"], T["art-skin"])).toBeGreaterThanOrEqual(4.5);
    // 1.4.11: the face is a graphical object, and against the dark scene it
    // carries itself easily — that is the visibility the fill is for.
    expect(contrast(T["art-skin"], T["bloom-base"])).toBeGreaterThanOrEqual(3);
  });

  it("outlines the baby's face, because colour alone cannot separate it", () => {
    // The head overlaps the quilt's top edge, and NO light fill clears 3:1
    // against --in (#b0a4f2): pure white reaches 2.22:1, because the quilt is
    // at mid luminance. Recorded as a number so nobody re-opens it by trying
    // a slightly different cream.
    expect(contrast("#ffffff", T.in)).toBeLessThan(3);
    // So the separation is the stroke, and the stroke has to still be there.
    const face = /<circle cx="270" cy="102"[^/]*\/>/.exec(ART);
    expect(face, "the baby's face circle moved or changed shape").not.toBeNull();
    expect(face![0]).toMatch(/stroke="var\(--art-ink\)"/);
    expect(contrast(T["art-ink"], T.in)).toBeGreaterThanOrEqual(3);
  });

  it("CONTROL: fails the eye exactly as it was", () => {
    // What the human saw: a stork with no eye. --ink in the brochure's token
    // set, on the white head it is drawn on.
    expect(contrast(T.ink, "#ffffff")).toBeLessThan(1.3);
    // And the face, which was --warn-soft: a dark brown oval on a pale quilt.
    expect(contrast(T["warn-soft"], T.in)).toBeGreaterThan(4.5);
    expect(luminance(T["warn-soft"])).toBeLessThan(luminance(T.in));
  });

  it("is why no type is allowed onto the raw bloom", () => {
    // The reason the floor exists at all, stated as a number rather than as a
    // warning in a comment.
    expect(contrast(T.ink, T["bloom-glow"])).toBeLessThan(2);
  });
});

describe("CONTROL: the opacity floor is load-bearing", () => {
  it("drops --ink-3 under AA if the floor slips by five hundredths", () => {
    // CLAUDE.md rule 16. A floor that could be lowered without anything going
    // red is not a floor. At 0.94 the worst case is 4.82:1 and it crosses AA
    // just below 0.90, so 0.05 is the smallest slip that reliably fails.
    //
    // It was 0.04 until ADR-092 moved --ink-3 from #92a4ac to #a5a0c4 — which
    // is the control doing its job in the other direction: the number here
    // tracks the palette, so it had to be recomputed rather than relaxed until
    // it passed.
    const slipped = glassOver(T["bloom-glow"], GLASS_A - 0.05);
    expect(contrast(T["ink-3"], slipped)).toBeLessThan(4.5);
  });

  it("drops it further still at the alpha the prototype started from", () => {
    expect(contrast(T["ink-3"], glassOver(T["bloom-glow"], 0.8))).toBeLessThan(4);
  });
});

describe("CONTROL: the suite would notice a regression", () => {
  it("fails the pairing that ADR-073 fixed, if it came back", () => {
    const regressed: Record<string, string> = { ...T, paper: "#f4f7f7", "ink-3": "#7b8f96" };
    expect(contrast(regressed["ink-3"], regressed.paper)).toBeLessThan(4.5);
  });

  it("fails white on the primary button", () => {
    expect(contrast("#ffffff", T.de)).toBeLessThan(4.5);
  });
});

// --- the scheme has to be declared, not only defined ------------------------

/**
 * Hard-coded colours in `color:` / `background:` declarations, excluding the
 * two regions that are legitimately exempt: `@media print` (always white
 * paper) and the landing's illustration (a white stork on a coloured sky).
 *
 * Exclusion is by character range rather than by slicing and re-joining, so a
 * mistake in the ranges shows up as a hit rather than as silence.
 */
function hardCodedInterfaceColours(css: string): string[] {
  const exempt: Array<[number, number]> = [];
  const printAt = css.indexOf("@media print");
  if (printAt !== -1) exempt.push([printAt, css.indexOf("\n}", css.indexOf("\n  }", printAt)) + 2]);
  const landingAt = css.indexOf("Phase 7 stage H");
  if (landingAt !== -1) exempt.push([landingAt, css.length]);

  const out: string[] = [];
  for (const m of css.matchAll(/(?:color|background(?:-color)?):\s*(#[0-9a-fA-F]{3,6})/g)) {
    const i = m.index ?? 0;
    if (exempt.some(([a, b]) => i >= a && i < b)) continue;
    out.push(m[1]);
  }
  return out;
}

describe("the browser is told which scheme is real", () => {
  it("declares color-scheme: dark on the root", () => {
    // Without it the UA picks its own colours for the date picker on /intake
    // and /birth, the scrollbars, and the flash before first paint. It said
    // `light dark` until ADR-092; with one scheme that was no longer true, and
    // it was why the date field on /intake rendered as a white box with black
    // text in the middle of a violet form.
    expect(CSS).toMatch(/color-scheme:\s*dark\s*;/);
    expect(CSS).not.toMatch(/color-scheme:\s*light dark/);
  });

  it("declares no second scheme anywhere", () => {
    // ADR-092. A `prefers-color-scheme` block that nothing measures is exactly
    // how ADR-073 happened — a whole set added under a sentence that was
    // already false. If one comes back it arrives with its own table and its
    // own pairings, and this line is what forces that conversation.
    expect(CSS).not.toMatch(/@media\s*\(prefers-color-scheme/);
  });

  it("CONTROL: notices a second scheme reappearing", () => {
    const regressed = CSS.replace(
      "@media (forced-colors: active)",
      "@media (prefers-color-scheme: light)",
    );
    expect(regressed, "the mutation did not apply").not.toBe(CSS);
    expect(regressed).toMatch(/@media\s*\(prefers-color-scheme/);
  });

  it("leaves no hard-coded colour in the interface", () => {
    // @media print is always on white paper and is exempt; the landing's
    // illustration is allowed its own white stork and white clouds. Everything
    // else must be a token, or dark mode simply will not reach it.
    expect(hardCodedInterfaceColours(CSS)).toEqual([]);
  });

  it("CONTROL: that matcher catches one", () => {
    const regressed = CSS.replace("color: var(--on-accent);", "color: #fff;");
    expect(regressed).not.toBe(CSS);
    expect(hardCodedInterfaceColours(regressed)).toContain("#fff");
  });

  it("CONTROL: it is looking at the interface, not at an empty string", () => {
    // The exempt regions are exempt because they really do contain such
    // colours. If the scanner were pointed at nothing, this would be empty too.
    expect(CSS.slice(CSS.indexOf("@media print"))).toMatch(/color:\s*#000/);
    expect(hardCodedInterfaceColours("a { color: #123456; }")).toEqual(["#123456"]);
  });
});

// ---------------------------------------------------------------------------
// Control feedback
// ---------------------------------------------------------------------------

/**
 * `:hover` rules that are NOT nested inside an `@media (hover: hover)` block.
 *
 * On a touch screen `:hover` sticks after the tap, so the last control touched
 * stays looking pressed until something else is. Brace-counted rather than
 * line-matched, because the guard is a wrapper and a regex cannot see nesting.
 */
function unguardedHoverRules(css: string): string[] {
  const out: string[] = [];
  const stack: boolean[] = [];
  let depth = 0;
  let chunkStart = 0;
  for (let i = 0; i < css.length; i++) {
    if (css[i] === "{") {
      const head = css.slice(chunkStart, i).replace(/\/\*[\s\S]*?\*\//g, "").trim();
      const guarded = stack.some(Boolean) || /@media[^{]*\(\s*hover\s*:\s*hover\s*\)/.test(head);
      if (head.includes(":hover") && !head.startsWith("@") && !guarded) {
        out.push(head.split("\n").pop()!.trim());
      }
      stack.push(guarded);
      depth++;
      chunkStart = i + 1;
    } else if (css[i] === "}") {
      stack.pop();
      depth--;
      chunkStart = i + 1;
    }
  }
  return out;
}

describe("a hover rule never sticks on a touch screen", () => {
  it("guards every one of them", () => {
    expect(unguardedHoverRules(CSS)).toEqual([]);
  });

  it("CONTROL: notices an unguarded one", () => {
    expect(unguardedHoverRules(".btn-primary:hover { color: red; }")).toEqual([".btn-primary:hover"]);
  });

  it("CONTROL: and accepts a guarded one", () => {
    expect(unguardedHoverRules("@media (hover: hover) { .btn-primary:hover { color: red; } }")).toEqual([]);
  });

  it("CONTROL: the scanner is actually finding the real rules", () => {
    // If it found nothing at all, the first assertion would pass vacuously.
    expect(CSS.match(/:hover/g)?.length ?? 0).toBeGreaterThanOrEqual(5);
  });

  it("gives every control a pressed state, which is the only feedback a thumb gets", () => {
    expect(CSS).toMatch(/:active[\s\S]{0,120}transform:\s*scale\(/);
  });
});
