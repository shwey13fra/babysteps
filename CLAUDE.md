# Project: BabySteps Germany

Deterministic dual-track deadline timeline (German administrative + Indian consular) for expat
parents, plus a RAG answer layer grounded only in cited official sources. Hesse/Berlin, GKV, India.

## Reference documents

Read the relevant document. Never infer its contents.

| Document | Authoritative for |
| --- | --- |
| `PRD-BabySteps-Germany-v1.0.docx` | Scope: features, MoSCoW, priorities, metrics, what is out |
| `babysteps-build-brief-v2-vercel-supabase.md` | Architecture, repo structure, SQL schema, security spec |
| `docs/design-system.md` | Design: colour, type, layout, components, motion, voice |
| `docs/legal-compliance-pack.md` | Legal: Impressum, GDPR, RDG/StBerG boundaries, disclaimer |
| `babysteps-execution-playbook-v1.1.md` | Phase order, per-phase prompts, VERIFY gates |
| `docs/f2b-birth-event-and-rules-addendum.md` | Rule-file schema, birth event, the twelve rules |

On conflict: PRD wins on scope, brief wins on architecture, playbook wins on build order.

The PRD, brief and playbook are present locally but NOT committed while this repo is public.
They join the repo when it goes private, or at Phase 7. Ask me for them if they are missing.

## Non-negotiable working rules

1. SCOPE LOCK: Implement ONLY what the current instruction asks. If you believe any change outside
   that scope is necessary (renaming files, adding dependencies, altering schemas, refactoring,
   changing configs, touching another module), STOP and ask me first, stating what and why.
   This applies even to "obvious improvements."
   Exception, ruled 2026-11-04: extracting a shared helper to make a module pure or testable is
   WITHIN scope when the alternative is duplicating it. Duplicating is the scope violation. Move
   it, never copy it, and say so in the summary.
2. PLAN FIRST: Before writing any code in a session, present a short plan (files to create/change,
   approach, edge cases). Wait for my approval.
3. NO SILENT FIXES: If a test fails or a type error appears, tell me what broke and your proposed
   fix before applying it, unless the fix is a typo in code you wrote this session.
4. THE LLM NEVER COMPUTES DATES. All timeline dates come from lib/timeline (pure TypeScript).
5. Dependencies allowed without asking: next, react, zod, yaml, @anthropic-ai/sdk,
   @supabase/supabase-js, @upstash/ratelimit, @upstash/redis, resend, ics, vitest, tsx,
   cheerio, pdf-parse. ANYTHING else: ask first.
6. Prompts live in lib/prompts/ as versioned files (answer.v1.md, guard.v1.md). Never inline.
7. Never import the Supabase service-role client into any client component or file reachable
   from the client bundle.
8. Every /api/ask response must satisfy the zod Answer contract; the UI never renders an
   'answered' response without at least one citation.
9. After completing a task, run the relevant tests/typecheck and show me the results before
   declaring it done. End every task summary with: "Changes outside discussed scope: NONE" or
   an explicit list.
10. Conventional commits at green checkpoints only (feat:, fix:, test:, docs:, chore:).
11. Every non-obvious decision gets docs/adr/NNN-title.md (context, decision, alternatives,
    consequence) — max 15 lines.
12. DEADLINE HONESTY: a deadline whose rule file says kind: soft or advisory must never be
    described anywhere — UI, answer, e-mail — as a legal or statutory deadline.
13. NO INDIVIDUAL CASE ASSESSMENT: never state, predict or imply this user's entitlement,
    eligibility, amount, or the outcome of their application, and never calculate an amount
    they would receive. State the rule, then name the authority that decides. (RDG / StBerG —
    see docs/legal-compliance-pack.md §3.)
14. German terms and their English glosses come from data/glossary.de-en.yaml. Never invent a
    gloss inline; if a term is missing, add it to the glossary and say so.
15. Never commit a secret, a fetched corpus file, or any real person's contact details.
16. NEGATIVE CONTROLS: when a test is loosened or a matcher narrowed, add a control proving the
    check can still fail, in the same commit. Three gates have now been caught on their way to
    failing open — the budget preflight, the golden loader, and the ICS rule-12/13 matchers —
    so this is a standing rule, not a habit. A check that cannot fail is worse than no check,
    because it reports safety.

## Commands

| Task | Command | Status |
| --- | --- | --- |
| Typecheck | `npm run typecheck` | works |
| Run tests | `npm test` | works |
| Single test file | `npx vitest run tests/timeline/dates.test.ts` | works |
| Lint | `npm run lint` | works |
| Dev server | `npm run dev` | works |
| Production build | `npm run build` | works |
| Engine output | `/dev/timeline?birth=YYYY-MM-DD&diff=1&today=YYYY-MM-DD` | works |
| Run ingestion | `fetch.ts [--force]` → `parse.ts` → `chunk.ts` → `embed.ts [--force]` → `push.ts [--replace]`, each `npx tsx scripts/ingest/<name>` | works |
| Inspect corpus | `npx tsx scripts/ingest/query.ts "<query>" [--jurisdictions federal,hesse] [--k 5]` | works |
| Verify golden annotations | `npx tsx scripts/eval/golden-drift.ts` | works |
| Check golden retrieval | `npx tsx scripts/eval/verify-golden.ts` | works |
| Calibrate refusal threshold | `npx tsx scripts/eval/calibrate.ts` | works — retrieval only, no model calls |
| Which rows fall below the refusal floor | `npx tsx scripts/eval/probe-refusal.ts` | works — retrieval only, no model calls |
| Whether section completion supplies the missing Absätze | `npx tsx scripts/eval/probe-completion.ts` | works — retrieval only, no model calls |
| Displacement pre-check: what completion adds, and whether anything is dropped | `npx tsx scripts/eval/probe-displacement.ts [--category ANSWER]` | works — retrieval only, no model calls |
| Security posture gate (rule 7, no innerHTML, NEXT_PUBLIC_ allow-list, /dev guard) | `npx vitest run tests/security/posture.test.ts` | works — replaces the grep below |
| Deployed-origin smoke, 32 checks (free) | `npx tsx scripts/security/deploy-smoke.ts --url <origin>` | works — headers, cookies, /dev 404, Impressum, processors, fra1, ICS |
| Kill switch check (free) | `npx tsx scripts/security/rate-limit-check.ts --kill-switch` | works — expects 503 when `ASK_DISABLED=1` |
| Rate-limit loop (**spends ~20 classifier calls**) | `npx tsx scripts/security/rate-limit-check.ts --limit --yes --url <origin>` | works — run against production in Stage E |
| Rule-7 check: nothing client-reachable imports the service-role client | `f=$(grep -rl '"use client"' app lib); echo "client components: $(printf '%s' "$f" \| grep -c .)"; [ -z "$f" ] \|\| grep -n "supabase/server" $f` | works — prints its denominator; `0 client components` is "nothing to check yet", not a pass |
| Run eval (full baseline, 48 rows, ~$3.07) | `npx tsx scripts/eval/run.ts --label <name>` | works |
| Run eval (one row, a smoke test) | `npx tsx scripts/eval/run.ts --limit 1` | works — partial, writes no `eval_runs` row |
| Run eval (named rows, ~$0.07 each) | `npx tsx scripts/eval/run.ts --only A-08,R-05` | works — partial; **verify a fix on its own rows before buying a baseline** |

Replace each TBD with the real command in the phase that creates it. Every dependency is pinned
exactly, no carets: `typescript` is held at 6.x (typescript-eslint rejects TS 7) and `eslint` at
9.x (eslint-config-next bundles eslint-plugin-react 7.37.5, which crashes on eslint 10). Both are
upstream constraints — check before bumping either.

## Repo map

| Path | Contents |
| --- | --- |
| `app/` | Next.js App Router: routes and API handlers. Phase 1+ |
| `lib/` | `timeline/` engine, `rag/`, `prompts/`, `schemas.ts`, `supabase/` clients |
| `data/` | `rules/*.yaml`, `glossary.de-en.yaml`, `golden/`, `corpus_manifest.yaml` |
| `data/raw/`, `data/cache/` | Fetched corpus payload. Gitignored, never committed |
| `scripts/` | Local `tsx` scripts: `ingest/`, `eval/`. Never run in production |
| `supabase/` | `migrations/*.sql` (schema is code), `seed.sql` |
| `docs/` | Design system, legal pack, addendum, `mockup.html`, `case-study.html`, `adr/` |
| `eval/` | `reports/*.md`, committed including failing runs |
| `tests/` | Vitest. Timeline engine covered exhaustively |

`docs/case-study.html` is the project's outward-facing write-up and states measured figures — test
counts, the six eval gates, the ADR count, the open-items list. When any of those change, update it
in the same session and republish the shareable copy linked in its header comment, or the external
version becomes the stale one. The two files differ ONLY in their font block: the repo copy
self-hosts, because "never fetch a font from a Google domain" applies here too.

## Never do

- Never commit a secret, a key, or a database connection string.
- Never commit anything under `data/raw/` or `data/cache/`.
- Never commit a real person's name, e-mail or contact details — beta lists stay out of the repo.
- Never hard-code the Impressum address. It renders from `IMPRESSUM_*` env vars. Once the repo is
  public that address is permanent, and unlike a key it cannot be rotated.
- Never add a `NEXT_PUBLIC_` prefix to anything except the Supabase URL and the anon key.
- Never fetch a font, script or style from a Google domain. Self-host via `next/font/local`.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
