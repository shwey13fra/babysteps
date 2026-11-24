# Architecture decision records

One ADR per non-obvious decision. Copy `000-template.md` to `NNN-kebab-title.md`, max 15 lines
(CLAUDE.md rule 11). Never edit an accepted ADR — supersede it with a new one and update Status.

Add a row below in the same commit that adds the ADR.

## Index

| ADR | Title | Status |
| --- | --- | --- |
| 000 | Template — not a decision | — |
| 007 | Embedding model choice, with the cross-lingual comparison table | accepted |
| 008 | Reciprocal rank fusion replaces the weighted-sum hybrid | accepted |
| 009 | Refusal threshold is 0.43 top cosine, and it is a floor, not the refusal mechanism | accepted |
| 010 | Elternzeit notice anchored to the due date at −49 days | accepted |
| 011 | Keep the jurisdiction filter despite no live state-scoped rule | accepted |
| 012 | Ingest gesetze-im-internet via official downloads, never by scraping | superseded by 013 |
| 013 | robots.txt permits fetching; XML ingestion kept for structure | accepted, supersedes 012 |
| 014 | Consular sources are hand-curated because crawling them is forbidden | accepted, facts amended by 016, reasoning corrected by 019 |
| 015 | The lexical half ORs its terms; AND made it return nothing | accepted |
| 016 | Permission is checked live at fetch time, not recorded in the manifest | accepted |
| 017 | Statute and guidance are ranked in separate pools | accepted |
| 018 | The BEEG §28 cohort boundary is asserted by neither the golden set nor an answer | accepted |
| 019 | Consular text is hand-curated because it is unreachable, not because it is forbidden | accepted, corrects 014 |
| 020 | Glossary triggers match real phrasing; one phrasing excluded to protect ADR-009 | accepted |
| 021 | BEEG §1(8) is reached through the lexical half, not by re-chunking §1 | accepted |

<!-- 022–085 are NOT indexed. The "add a row in the same commit" rule above stopped being
     followed after 021; the files exist in this directory and are the source of truth. Noticed
     2026-11-18 while adding 086. Backfilling is a separate job and has not been done — this note
     is here so the gap is visible rather than being mistaken for "there are no ADRs after 021". -->

| 086 | The brochure may move, the instrument may not — motion is permitted on `/` only | accepted, amends design-system §6 |
| 087 | A dark scheme, measured rather than asserted | accepted, adds design-system §2b |
| 088 | A rule may say how to start, not only when it is due | accepted, adds `how_to` to the rule schema |
| 089 | The rail measures time | accepted, proportional row spacing + a sticky today band on `/timeline` |
| 090 | The row says whether you can act yet | accepted, window state leads the metadata line |

## Reserved numbers

Assigned by the source documents before the work started. Keep these free.

| ADR | Title | Source |
| --- | --- | --- |
| 001 | All-TypeScript monorepo | brief §1.1 |
| 002 | Supabase Postgres as the entire data plane | brief §1.2 |
| 003 | EU by default — Frankfurt and fra1 | brief §1.3 |
| 004 | Deterministic dates, generative language | brief §1.4 |
| 005 | No accounts at MVP | brief §1.5 |
| 006 | Ingestion is offline | brief §1.6 |

## Resolved

**Numbering collision on 002.** Brief §1 reserves ADRs 001–006 for the six architecture decisions;
playbook Phase 1 separately instructed "write ADR-002" for the `elternzeit_notify_employer` anchor
ambiguity. Resolved 2026-10-01: the Elternzeit anchor is **ADR-010**, and 001–006 stay reserved.
