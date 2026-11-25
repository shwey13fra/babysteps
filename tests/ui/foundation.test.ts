// Phase 6 stage A: the design tokens, the type scale, and the font wiring.
//
// Every invariant here is driven by something that fails SILENTLY, per the house
// rule that a checker which cannot fail is not a check:
//
//   - a mistyped hex in globals.css produces a slightly wrong colour nobody
//     notices, so the tokens are read out of docs/design-system.md itself rather
//     than hardcoded here. If the doc changes, this test changes with it.
//   - a Google font URL is a live Abmahnung risk (docs/legal-compliance-pack.md)
//     and item 7 of the Phase 6 VERIFY gate is pass/fail on it. A browser Network
//     tab catches it once; this catches it on every run.
//   - a `src` path in fonts.ts that does not exist on disk fails the build, but a
//     font file that exists and is never referenced ships bytes for nothing.

import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();
const CSS = readFileSync(join(ROOT, "app/globals.css"), "utf8");
const FONTS_TS = readFileSync(join(ROOT, "app/fonts.ts"), "utf8");
const DESIGN = readFileSync(join(ROOT, "docs/design-system.md"), "utf8");

/**
 * Source with comments removed.
 *
 * The structural checks below are about what the CODE does. `app/fonts.ts`
 * deliberately explains in prose that a fonts.googleapis.com request is an
 * Abmahnung risk, and a comment saying why we never call Google is the opposite
 * of calling Google — scanning raw text flagged that comment as a violation.
 * Line comments are matched only when they begin a line, so the `//` inside a
 * `https://` string literal survives and would still be caught.
 */
function code(src: string): string {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split("\n")
    .filter((l) => !l.trimStart().startsWith("//"))
    .join("\n");
}

const FONTS_CODE = code(FONTS_TS);

/**
 * A colour table from one section of the design system. Rows look like:
 *   | `--paper` | `#F4F7F7` | Page ground |
 *
 * Scoped to a section because there are two tables since 2026-11-18 — §2 light
 * and §2b dark — and a parser that swept the whole document would check the
 * dark hexes against the light `:root` and report every one of them wrong.
 */
function tokensFromSection(heading: string, until: string): Array<{ token: string; hex: string }> {
  const from = DESIGN.indexOf(heading);
  if (from === -1) throw new Error(`design-system.md has no section "${heading}"`);
  const to = DESIGN.indexOf(until, from + heading.length);
  if (to === -1) throw new Error(`design-system.md has no section "${until}" after "${heading}"`);
  const out: Array<{ token: string; hex: string }> = [];
  for (const line of DESIGN.slice(from, to).split("\n")) {
    const m = line.match(/^\|\s*`(--[a-z0-9-]+)`\s*\|\s*`(#[0-9A-Fa-f]{6})`\s*\|/);
    if (m) out.push({ token: m[1], hex: m[2] });
  }
  return out;
}

/** The one `:root`. ADR-092: there is no second scheme block to read. */
function cssBlock(): string {
  const at = CSS.indexOf(":root {");
  return CSS.slice(at, CSS.indexOf("\n}", at));
}

const PALETTE_TOKENS = tokensFromSection("## 2. Colour", "## 2b.");
// §2b stopped being a table on 2026-11-25 — it is now prose explaining why
// there is no second scheme — so the brochure table is read between §2c and
// §3. The terminator matters: when §2c was added on 2026-11-25 this parser
// still ran to "## 3. Type" and swept the new tokens into the set it was
// checking, which is the same failure its own comment warns about.
const BROCHURE_TOKENS = tokensFromSection("## 2c. Colour", "## 3. Type");

/** Every `--token: #hex` declaration in a block, as a map. */
function declaredHexes(block: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const m of block.matchAll(/(--[a-z0-9-]+)\s*:\s*(#[0-9A-Fa-f]{6})/g)) {
    out.set(m[1], m[2].toLowerCase());
  }
  return out;
}

describe("design tokens come from design-system.md §2", () => {
  it("finds the colour table at all", () => {
    // Guards the parser: if the table moves or its formatting changes, every
    // assertion below would vacuously pass on an empty list.
    expect(PALETTE_TOKENS.length).toBe(20);
  });

  it.each(PALETTE_TOKENS)("declares $token as $hex", ({ token, hex }) => {
    const decl = cssBlock().match(new RegExp(`${token}\\s*:\\s*(#[0-9A-Fa-f]{6})`));
    expect(decl, `${token} is not declared in :root`).not.toBeNull();
    expect(decl?.[1]?.toLowerCase()).toBe(hex.toLowerCase());
  });

  it("declares no second scheme, and §2b says so", () => {
    // ADR-092. THIS REPLACES "documents the same tokens in both schemes",
    // which had two tables to compare and now has one. The guard that test
    // was really providing — that no screen ends up half-themed — is now
    // provided by there being nothing to half-theme, and this is what keeps
    // that true. A scheme that reappears without a table is how ADR-073
    // happened.
    expect(CSS).not.toMatch(/@media\s*\(prefers-color-scheme/);
    expect(DESIGN).toMatch(/## 2b\. Colour — why there is no second scheme/);
    expect(CSS).toMatch(/color-scheme:\s*dark\s*;/);
  });

  it("CONTROL: notices a scheme block coming back", () => {
    const regressed = CSS.replace(
      "@media (forced-colors: active)",
      "@media (prefers-color-scheme: light)",
    );
    expect(regressed, "the mutation did not apply").not.toBe(CSS);
    expect(regressed).toMatch(/@media\s*\(prefers-color-scheme/);
  });

  it("finds the brochure table, and it is the six tokens of §2c", () => {
    // Same guard as above: a formatting change would otherwise make every
    // assertion below pass over an empty list.
    expect(BROCHURE_TOKENS.length).toBe(8);
    expect(BROCHURE_TOKENS.map((t) => t.token).sort()).toEqual([
      "--art-ink",
      "--art-skin",
      "--bloom-base",
      "--bloom-glass",
      "--bloom-glow",
      "--bloom-haze",
      "--bloom-rim",
      "--cloth",
    ]);
  });

  it.each(BROCHURE_TOKENS)("declares $token as $hex in :root", ({ token, hex }) => {
    const decl = cssBlock().match(new RegExp(`${token}\\s*:\\s*(#[0-9A-Fa-f]{6})`));
    expect(decl, `${token} is not declared in :root`).not.toBeNull();
    expect(decl?.[1]?.toLowerCase()).toBe(hex.toLowerCase());
  });

  it("keeps the brochure tokens out of the product's own table", () => {
    // §2c is decoration and §2 is the palette, and the two must not blur:
    // a --bloom-* that turned up in §2 would mean the bloom had leaked off
    // the brochure onto the routes that carry dates.
    const palette = PALETTE_TOKENS.map((t) => t.token);
    const overlap = BROCHURE_TOKENS.map((t) => t.token).filter((t) => palette.includes(t));
    expect(overlap).toEqual([]);
  });

  it("no longer restates the palette inside `.landing`", () => {
    // ADR-092. `.landing` used to carry twenty hexes copied out of the dark
    // block, and a test compared the two copies so the duplicate could not go
    // stale. The product is now that ground, so the duplication is gone and
    // the drift test went with it — a comparison with nothing to compare is a
    // check that cannot fail, which CLAUDE.md rule 16 says is worse than no
    // check. THIS is what replaces it: the restatement must stay gone, so
    // nobody reintroduces an unwatched second copy.
    const section = CSS.indexOf("Phase 7 stage H");
    expect(section, "the landing section is missing").toBeGreaterThan(-1);
    const at = CSS.indexOf("\n.landing {", section);
    const landing = CSS.slice(at, CSS.indexOf("\n}", at));
    const palette = new Set(PALETTE_TOKENS.map((t) => t.token));
    const restated = [...declaredHexes(landing).keys()].filter((t) => palette.has(t));
    expect(restated).toEqual([]);
  });

  it("CONTROL: notices a palette token restated there", () => {
    const section = CSS.indexOf("Phase 7 stage H");
    const at = CSS.indexOf("\n.landing {", section);
    const landing = CSS.slice(at, CSS.indexOf("\n}", at));
    const regressed = landing.replace(
      "  position: relative;",
      "  --ink: #ffffff;\n  position: relative;",
    );
    expect(regressed, "the mutation did not apply").not.toBe(landing);
    const palette = new Set(PALETTE_TOKENS.map((t) => t.token));
    expect([...declaredHexes(regressed).keys()].filter((t) => palette.has(t))).toEqual(["--ink"]);
  });

  it("sets the 56px date gutter and the 560px measure from §4", () => {
    expect(CSS).toMatch(/--gutter:\s*56px/);
    expect(CSS).toMatch(/--measure:\s*560px/);
  });
});

describe("type scale and German handling, design-system.md §3", () => {
  it("puts tabular-nums on the body, so the date gutter stays aligned", () => {
    expect(CSS).toMatch(/font-variant-numeric:\s*tabular-nums/);
  });

  it("sets hyphens: auto and targets [lang=de]", () => {
    expect(CSS).toMatch(/hyphens:\s*auto/);
    expect(CSS).toMatch(/\[lang="de"\]/);
  });

  it("uses the §3 sizes for the three text roles", () => {
    expect(CSS).toMatch(/font:\s*600\s+27px\/32px/); // screen title
    expect(CSS).toMatch(/font:\s*500\s+17px\/24px/); // item title
    expect(CSS).toMatch(/font:\s*400\s+15px\/24px/); // body
    expect(CSS).toMatch(/font:\s*400\s+13px\/18px/); // metadata and § ref
  });

  it("reserves the mono stack for the § reference, not for body text", () => {
    expect(CSS).toMatch(/--mono:/);
    // The body font shorthand must resolve to the sans stack.
    const body = CSS.match(/body\s*\{[\s\S]*?\}/)?.[0] ?? "";
    expect(body).toContain("var(--sans)");
    expect(body).not.toContain("var(--mono)");
  });

  it("honours prefers-reduced-motion, per §6", () => {
    expect(CSS).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  });
});

describe("no font is ever requested from a Google domain", () => {
  const appFiles: string[] = [];
  (function walk(dir: string) {
    for (const entry of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
      const rel = `${dir}/${entry.name}`;
      if (entry.isDirectory()) walk(rel);
      else if (/\.(ts|tsx|css)$/.test(entry.name)) appFiles.push(rel);
    }
  })("app");

  it("reads some app files, so the scan below is not vacuous", () => {
    expect(appFiles.length).toBeGreaterThan(4);
  });

  it.each(["googleapis.com", "gstatic.com", "fonts.google.com", "next/font/google"])(
    "never mentions %s anywhere under app/",
    (needle) => {
      const offenders = appFiles.filter((f) =>
        code(readFileSync(join(ROOT, f), "utf8")).includes(needle),
      );
      expect(offenders, `${needle} found in ${offenders.join(", ")}`).toEqual([]);
    },
  );

  it("loads fonts through next/font/local only", () => {
    expect(FONTS_CODE).toContain('from "next/font/local"');
  });
});

describe("the committed font files and fonts.ts agree", () => {
  const dir = "app/fonts";
  const onDisk = readdirSync(join(ROOT, dir)).filter((f) => f.endsWith(".woff2"));

  it("commits exactly the eight faces the design system asks for", () => {
    // Sans 400/500/600 and Mono 400, each in latin and latin-ext. Nothing else:
    // every extra weight is bytes on a phone in a waiting room.
    expect(onDisk.sort()).toEqual(
      [
        "plex-mono-latin-400.woff2",
        "plex-mono-latin-ext-400.woff2",
        "plex-sans-latin-400.woff2",
        "plex-sans-latin-500.woff2",
        "plex-sans-latin-600.woff2",
        "plex-sans-latin-ext-400.woff2",
        "plex-sans-latin-ext-500.woff2",
        "plex-sans-latin-ext-600.woff2",
      ].sort(),
    );
  });

  it.each(readdirSync(join(ROOT, "app/fonts")).filter((f) => f.endsWith(".woff2")))(
    "references %s from fonts.ts",
    (file) => {
      expect(FONTS_TS).toContain(file);
    },
  );

  it("every src path in fonts.ts exists on disk", () => {
    const paths = [...FONTS_TS.matchAll(/path:\s*"\.\/(fonts\/[^"]+)"/g)].map((m) => m[1]);
    expect(paths.length).toBe(8);
    for (const p of paths) expect(existsSync(join(ROOT, "app", p)), p).toBe(true);
  });

  it("does not preload the latin-ext faces", () => {
    // Measured in the build output: without this, all 8 files land in
    // <link rel="preload"> and a German or English page pulls 164 KB instead of
    // the 84 KB it needs.
    const extBlocks = FONTS_CODE.split("export const").filter((b) =>
      b.includes('"./fonts/plex-sans-latin-ext-400.woff2"') ||
      b.includes('"./fonts/plex-mono-latin-ext-400.woff2"'),
    );
    expect(extBlocks.length).toBe(2);
    for (const b of extBlocks) expect(b).toMatch(/preload:\s*false/);
  });

  it("keeps @fontsource out of the dependency tree entirely", () => {
    // The .woff2 files were extracted once and committed; nothing may resolve a
    // font at build time.
    const pkg = readFileSync(join(ROOT, "package.json"), "utf8");
    expect(pkg).not.toContain("fontsource");
  });
});

// ---------------------------------------------------------------------------
// WCAG 2.2 AA 2.4.11 — Focus Not Obscured (Minimum). Added 2026-11-24.
// ---------------------------------------------------------------------------
//
// The today band is sticky (ADR-089), so a row link that keyboard focus scrolls
// to the top of the scrollport lands under it. Measured in the browser before
// the fix existed: of twelve row links, FOUR were obscured and two were 100%
// hidden. `scroll-padding-top` is the documented remedy, and it is a magic
// number that has to stay larger than a height computed somewhere else in the
// same file - exactly the pair this project keeps finding drifted apart.
describe("keyboard focus is never hidden behind the sticky today band", () => {
  /** `.today { padding: 6px 18px }` plus a 13/18 caption = 30px. */
  function bandHeightPx(): number {
    const block = code(CSS).match(/\.today\s*\{([^}]*)\}/);
    expect(block, ".today rule not found in globals.css").toBeTruthy();
    const padding = block![1].match(/padding:\s*(\d+)px/);
    const font = block![1].match(/position:\s*sticky/);
    expect(font, ".today is no longer sticky - this check may be obsolete").toBeTruthy();
    expect(padding, ".today has no px padding shorthand").toBeTruthy();
    const capLine = code(CSS).match(/\.today\s+\.cap\s*\{[^}]*font:\s*\d+\s+\d+px\/(\d+)px/);
    expect(capLine, ".today .cap line-height not found").toBeTruthy();
    return Number(padding![1]) * 2 + Number(capLine![1]);
  }

  it("declares scroll-padding-top on the scrollport", () => {
    const html = code(CSS).match(/html\s*\{[^}]*scroll-padding-top:\s*(\d+)px/);
    expect(html, "no scroll-padding-top: focus can land under the sticky band").toBeTruthy();
  });

  it("reserves at least the band's own height, computed from the stylesheet", () => {
    const declared = Number(code(CSS).match(/scroll-padding-top:\s*(\d+)px/)![1]);
    const band = bandHeightPx();
    // The control: this fails if the band grows, if the padding is edited, or
    // if someone trims scroll-padding-top back toward zero. It cannot pass by
    // accident, because neither number is written here.
    expect(band, "band height changed unexpectedly").toBe(30);
    expect(declared).toBeGreaterThanOrEqual(band);
  });
});
