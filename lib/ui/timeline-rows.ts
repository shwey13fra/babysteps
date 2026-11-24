// lib/ui/timeline-rows.ts
//
// The timeline screen, as data. Pure functions, no React, no fs, no clock.
//
// This module exists so the regression requirement can be a unit test rather
// than a browser assertion: "timeline screen dates must be identical to
// /dev/timeline engine output for the same profile". /dev/timeline is a JSON
// dump of buildTimeline, so asserting these rows against buildTimeline output IS
// asserting them against /dev/timeline. See tests/ui/timeline-rows.test.ts.
//
// Nothing here invents a date. The gutter date comes from the engine's own
// `keyDate`, the same function the birth diff uses, so the timeline and /birth
// can never disagree about which day an item sits on.

import type { ISODate } from "../timeline/dates";
import { diffDays } from "../timeline/dates";
import { keyDate } from "../timeline/key-date";
import { hasIndianParent } from "../timeline/applies";
import type { Bundesland, IntakeProfile, TimelineItem, TimelineResponse } from "../schemas";
import { closedDayShort } from "./item-view";
import { formatGutterDate, formatLongDate } from "./format-date";

// ---------------------------------------------------------------------------
// Dates, as the gutter shows them
// ---------------------------------------------------------------------------

// Moved to ./format-date on 2026-11-15 so item-view.ts can use them without the
// two modules importing each other (ADR-079). Re-exported because several
// callers and tests import them from here.
export { formatGutterDate, formatLongDate, formatLongDateWithYear } from "./format-date";

export function pregnancyWeek(dueDate: ISODate, on: ISODate): number | null {
  const daysToDue = diffDays(on, dueDate);
  const week = 40 - Math.floor(daysToDue / 7);
  return week >= 1 && week <= 45 ? week : null;
}

// ---------------------------------------------------------------------------
// The row model
// ---------------------------------------------------------------------------

export type DotStyle = "filled" | "hollow" | "done";
export type RowState = "done" | "current" | "plain";
export type Chip = { kind: "warn" | "stop"; text: string };

export type TimelineRow = {
  id: string;
  /** The ISO date the gutter renders. Always the engine's keyDate. */
  iso: ISODate;
  /** `12 Oct` */
  date: string;
  /** The gutter's second line: `est.`, a year, or empty. */
  dateNote: string;
  dot: DotStyle;
  title_en: string;
  term_de?: string;
  /** The one metadata line. design-system.md §5. */
  metaLine: string;
  chip: Chip | null;
  state: RowState;
  /**
   * How far below the previous row on the SAME rail this row sits, and the
   * interval that distance represents. Absent on the do-next card, which is a
   * card and not a rail, and on the first row of a rail, which has nothing
   * above it to be distant from.
   */
  gap?: RailGap;
  estimated: boolean;
  consular: boolean;
  /** The reader marked this done. A profile fact, not an engine status. ADR-072. */
  done: boolean;
};

/**
 * §5: "in 9 days" and "was due 3 days ago" — a number, never an exclamation
 * mark. Amber at deadline − 14, red once overdue.
 *
 * `upcoming` deliberately gets no chip even with a deadline inside 14 days:
 * status.ts already ranks upcoming above urgent so that Standesamt registration
 * does not show an amber countdown a week before the baby is born. The chip
 * follows the status, not the day count.
 */
export function chipFor(item: TimelineItem): Chip | null {
  const days = item.days_until_deadline;
  if (item.status === "overdue") {
    if (days === undefined) return { kind: "stop", text: "overdue" };
    const n = Math.abs(days);
    return { kind: "stop", text: n === 1 ? "was due 1 day ago" : `was due ${n} days ago` };
  }
  if (item.status === "urgent" && days !== undefined) {
    if (days === 0) return { kind: "warn", text: "due today" };
    return { kind: "warn", text: days === 1 ? "in 1 day" : `in ${days} days` };
  }
  return null;
}

/**
 * The gutter's second line.
 *
 * `est.` when the date is still counted from a due date rather than a birth, a
 * four-digit year when the item falls outside the year the timeline is read in
 * (the mockup's "15 Nov · 2027" consular row), and otherwise nothing. A
 * pregnancy week is NOT shown per row: it would imply the week is a property of
 * the item, and for a birth-anchored item in an unknown year it would be false.
 */
export function dateNoteFor(item: TimelineItem, asOf: ISODate): string {
  const year = keyDate(item).slice(0, 4);
  if (year !== asOf.slice(0, 4)) return year;
  return item.certainty === "estimated" ? "est." : "";
}

/**
 * The single metadata line: §5 calls it "the whole trust mechanism compressed".
 * Every date says what it is counted from, which is rule 1 of the design system
 * — nothing on screen without provenance.
 */
/**
 * `Opens 8 Feb`, or `Opens 8 Feb 2027` when that is not the current year.
 *
 * The gutter's own convention (`dateNoteFor`), kept here deliberately: a bare
 * `8 Feb` on a row sitting fourteen months out reads as the coming February.
 */
function opensLabel(windowOpen: ISODate, asOf: ISODate): string {
  const short = formatGutterDate(windowOpen);
  const year = windowOpen.slice(0, 4);
  return `Opens ${year === asOf.slice(0, 4) ? short : `${short} ${year}`}`;
}

export function metaLineFor(item: TimelineItem, asOf: ISODate, bundesland?: Bundesland): string {
  const parts: string[] = [];

  // WHETHER THE READER CAN ACT ON THIS YET. Added 2026-11-24, because two rows
  // can share a deadline and not share a window: the Mutterschutz notice and
  // the Elternzeit notice both fall on 12 Apr 2027, the first open since
  // October and the second not until February. The only thing distinguishing
  // them on screen was the `.item.current` border - a claim with no provenance,
  // against design rule 1, and a human asked what the box meant.
  if (item.status === "past") {
    parts.push("Window has opened — check if this is done");
  } else if (item.certainty === "estimated") {
    // No date for a birth-anchored window: that window is itself an estimate,
    // so naming a day for it would assert a precision we do not have. The
    // `counted from the birth` clause below already says it cannot be open yet.
    parts.push("Estimated");
  } else if (item.status === "upcoming") {
    parts.push(opensLabel(item.window_open, asOf));
  } else if (item.status !== "overdue") {
    // `current` and `urgent`. Overdue is deliberately silent: §5 gives it the
    // red chip, and "Open now" beside "was due 3 days ago" would soften a
    // deadline that the voice rules say must never be softened.
    parts.push("Open now");
  }

  parts.push(item.track === "consular" ? "Indian consulate" : "German offices");
  parts.push(item.anchor === "birth" ? "counted from the birth" : "counted from your due date");

  // ADR-079. Joins the line that already exists rather than adding a second one:
  // §5 gives a row one metadata line, and twelve rows cannot carry twelve
  // sentences. The full sentence is on the item page and in the calendar entry.
  // Absent `bundesland` means we were not told where the reader is, so we say
  // nothing — never a guess, and never a silent "it's fine".
  const closed = bundesland ? closedDayShort(keyDate(item), bundesland) : null;
  if (closed) parts.push(closed);

  return parts.join(" · ");
}

export function dotFor(item: TimelineItem): DotStyle {
  if (item.status === "past") return "done";
  return item.certainty === "estimated" ? "hollow" : "filled";
}

export function stateFor(item: TimelineItem): RowState {
  if (item.status === "past") return "done";
  // §5: Current gets the one bordered surface card. Overdue and urgent are
  // carried by their chip, not by a second card competing with it.
  return item.status === "current" ? "current" : "plain";
}

/**
 * The German term to show beside an English title, or null.
 *
 * Several rules already name the term inside title_en - "Register the birth at
 * the Standesamt" - and appending term_de there produced "...at the Standesamt
 * Standesamt" on both the timeline and the item page. The term is worth showing
 * only when the English title does not already carry it, which is exactly the
 * case the design system's gloss pattern is for: the reader meets the German
 * word they will see on the form, next to the English they understand.
 */
export function termToShow(title_en: string, term_de?: string): string | null {
  if (!term_de) return null;
  return title_en.includes(term_de) ? null : term_de;
}

/**
 * The done treatment, applied on top of whatever status the engine returned.
 *
 * ADR-072. "Done" is something the reader told us, so it cannot be derived from
 * dates and `deriveStatus` knows nothing about it. It lands here, at the
 * presentation layer, where the other rules that are about the screen rather
 * than the law already live.
 *
 * Three things change, and the date is not one of them: the row greys (§5), the
 * dot goes to the done style, and the countdown chip is dropped. The chip is the
 * load-bearing part — telling a parent "was due 3 days ago" about something they
 * have just told us they finished would be the product arguing with them, and it
 * is also the one piece of this screen that is allowed to alarm.
 *
 * The deadline itself still shows. A marked-done item is still a dated
 * obligation, and we are not in a position to certify that it is discharged.
 */
export function toRow(
  item: TimelineItem,
  asOf: ISODate,
  done = false,
  /**
   * Where the reader is, for the closed-day clause (ADR-079). Optional because
   * `toRow` is called from tests and from the share view without a full profile
   * in hand; when it is absent the clause is simply not said.
   */
  bundesland?: Bundesland,
): TimelineRow {
  const iso = keyDate(item);
  return {
    id: item.id,
    iso,
    date: formatGutterDate(iso),
    dateNote: dateNoteFor(item, asOf),
    dot: done ? "done" : dotFor(item),
    title_en: item.title_en,
    ...(item.term_de === undefined ? {} : { term_de: item.term_de }),
    // A done row drops the closed-day clause for the same reason it drops the
    // countdown chip (ADR-072): the reader has told us this step is finished,
    // and "falls on a Saturday" is the product arguing with them about a trip
    // they have already made.
    metaLine: done ? doneMetaLine(item) : metaLineFor(item, asOf, bundesland),
    chip: done ? null : chipFor(item),
    state: done ? "done" : stateFor(item),
    estimated: item.certainty === "estimated",
    consular: item.track === "consular",
    done,
  };
}

/**
 * `Marked done · German offices · counted from the birth`.
 *
 * The mockup's greyed rows read "Marked done · …" (docs/mockup.html:240), and
 * the phrase is deliberately in the reader's voice: the product is reporting
 * what they said, not certifying that an office has processed anything.
 *
 * The provenance half of the line survives, because design-system rule 1 holds
 * for a done row too — the date is still on screen, so it still has to say what
 * it is counted from.
 */
function doneMetaLine(item: TimelineItem): string {
  const parts = ["Marked done"];
  // An estimated date stays labelled estimated after it is marked done. The
  // reader's claim is about the step, not about the date, and the date on the
  // row is still counted from a due date rather than a birth.
  if (item.certainty === "estimated") parts.push("estimated");
  parts.push(item.track === "consular" ? "Indian consulate" : "German offices");
  parts.push(item.anchor === "birth" ? "counted from the birth" : "counted from your due date");
  return parts.join(" · ");
}

// ---------------------------------------------------------------------------
// The rail measures time (design pass 2026-11-24)
// ---------------------------------------------------------------------------

export type RailGap = {
  /** Extra space above the row, in px. Additive to the row's own 22px. */
  px: number;
  /** The interval that space stands for, worded, or null when it is small. */
  label: string | null;
};

/**
 * Below this, two dates are close enough that the reader reads them as a
 * cluster and a label would be noise on every row.
 */
const LABEL_FROM_DAYS = 28;

/** Above this the curve is flat, so no gap can grow into a screen of paper. */
export const RAIL_GAP_MAX_PX = 96;

/** How many px of rail one gap earns. */
const RAIL_GAP_K = 10;

/**
 * Distance on the page for distance in time.
 *
 * `sqrt` and not a straight multiple: a straight multiple makes the eleven
 * months to the Indian passport a hundred times the three days between two
 * pre-birth deadlines, which is true and unreadable. The root keeps the
 * ORDERING of every gap while compressing the long tail, so a week, a month and
 * a quarter are all visibly different (0, 16, 45, 85px) and a year is the cap.
 *
 * Returns 0 for same-day and consecutive-day items, so a cluster stays a
 * cluster. Never negative: the rows are sorted by `iso` before this is called,
 * but a caller that sorted differently gets 0 rather than a row pulled upward.
 */
export function railGapPx(days: number): number {
  if (!Number.isFinite(days) || days <= 1) return 0;
  const raw = RAIL_GAP_K * (Math.sqrt(days) - 1);
  return Math.min(RAIL_GAP_MAX_PX, Math.round(raw));
}

/**
 * The interval in words, for the gaps big enough to need one.
 *
 * This is what makes the cap honest. Above `RAIL_GAP_MAX_PX` the rail stops
 * growing, so the distance alone would understate an eleven-month wait; the
 * label says the number the compression hides. Whole weeks and months, never
 * "about" and never "roughly" — the two dates either side are both on screen.
 */
export function gapLabelFor(days: number): string | null {
  if (!Number.isFinite(days) || days < LABEL_FROM_DAYS) return null;
  if (days < 60) {
    const weeks = Math.round(days / 7);
    return `${weeks} weeks`;
  }
  // No singular case, and that is not an oversight: the weeks branch above
  // covers everything below 60 days, so this one cannot produce 1. A dead
  // `months === 1 ? "1 month"` branch read as thoroughness while being
  // unreachable. The boundary is pinned in the tests.
  return `${Math.round(days / 30)} months`;
}

/**
 * Attaches each row's distance from the one above it on the same rail.
 *
 * Per rail, not across the whole timeline: `before` and `after` are two lists
 * with the today band between them, and measuring the first row of `after` from
 * the last row of `before` would put that distance on the wrong side of the
 * band.
 */
export function withRailGaps(rows: readonly TimelineRow[]): TimelineRow[] {
  return rows.map((row, i) => {
    if (i === 0) return row;
    const days = diffDays(rows[i - 1].iso, row.iso);
    return { ...row, gap: { px: railGapPx(days), label: gapLabelFor(days) } };
  });
}

// ---------------------------------------------------------------------------
// The screen
// ---------------------------------------------------------------------------

export type TimelineView = {
  /** Header: state, not branding. */
  header: { week: number | null; dueDate: string; birthDate: string | null; profileLine: string };
  /** The do-next card: at most three, the only filled card in the product. */
  doNext: TimelineRow[];
  /** Rows strictly before today, oldest first. */
  before: TimelineRow[];
  /** Rows on or after today. */
  after: TimelineRow[];
  /** The today band's own label. */
  today: { date: string; week: number | null };
};

/** §4: at most three actions in the do-next card. */
export const DO_NEXT_LIMIT = 3;

const DO_NEXT_ORDER: Record<string, number> = { overdue: 0, urgent: 1, current: 2 };

/**
 * Everything the timeline screen renders, derived from one engine response and
 * the profile that produced it.
 *
 * The split point is `as_of`, which the engine echoes back — not a fresh clock
 * reading. A screen that re-read the clock could place the today band on a
 * different day from the one the statuses were derived against.
 */
export function toView(
  response: TimelineResponse,
  profile: IntakeProfile,
  /**
   * Item ids the reader marked done, from their own browser (ADR-072). Absent
   * for the shared partner view: the share token carries the profile and
   * nothing else, so a partner sees the dates without the checkmarks.
   */
  completed: readonly string[] = [],
): TimelineView {
  const asOf = response.as_of;
  const done = new Set(completed);
  const rows = response.items
    .map((i) => toRow(i, asOf, done.has(i.id), profile.bundesland))
    // The engine orders by window_open (lib/timeline/index.ts:100) because that
    // is when a step becomes possible. The gutter renders keyDate - the
    // deadline when there is one (lib/timeline/key-date.ts). Those are two
    // different dates, and when they disagree the one column a parent reads
    // runs backwards: 14 Jan, 13 May, 20 May, 13 May. Seen on a phone,
    // 2026-11-14.
    //
    // The sort belongs here and not in the engine: window_open order is the
    // API's contract and the eval harness's input, and what changed is only
    // what the screen shows. ADR-075.
    //
    // This also settles an existing disagreement - the before/after split
    // below already keys off row.iso, so until now the split and the order
    // were derived from different dates.
    .sort((a, b) => a.iso.localeCompare(b.iso) || a.id.localeCompare(b.id));

  const doNext = response.items
    // A step the reader has marked done is not something to do next. It stays
    // on the timeline, greyed, because the date is still real — but the card
    // that says "do these three things" must not name it.
    .filter((i) => i.status in DO_NEXT_ORDER && !done.has(i.id))
    .sort(
      (a, b) =>
        DO_NEXT_ORDER[a.status] - DO_NEXT_ORDER[b.status] ||
        keyDate(a).localeCompare(keyDate(b)) ||
        a.id.localeCompare(b.id),
    )
    .slice(0, DO_NEXT_LIMIT)
    // `bundesland` matters most here. This is the card that says "do these
    // three things"; omitting the closed-day clause from it while the row
    // further down the page carries it is ADR-075 again — two code paths
    // building the same row, one of them updated.
    .map((i) => toRow(i, asOf, false, profile.bundesland));

  const before: TimelineRow[] = [];
  const after: TimelineRow[] = [];
  for (const row of rows) (row.iso < asOf ? before : after).push(row);

  // The engine's own test, not a second one: allowedJurisdictions decides
  // whether consular items exist at all, so the header must ask the same
  // question or it will name a track with no rows (or hide one that has them).
  const tracks = hasIndianParent(profile)
    ? "German offices · Indian consulate"
    : "German offices";

  return {
    header: {
      week: pregnancyWeek(profile.due_date, asOf),
      dueDate: formatLongDate(profile.due_date),
      // Both dates stay visible once the birth is recorded: every pre-birth
      // item is still anchored to the due date, so replacing it would hide the
      // thing those rows are counted from. Human ruling, 2026-11-06.
      birthDate: profile.birth_date === undefined ? null : formatLongDate(profile.birth_date),
      profileLine: `${profile.bundesland === "hessen" ? "Hessen" : "Berlin"} · ${tracks}`,
    },
    doNext,
    before: withRailGaps(before),
    after: withRailGaps(after),
    today: { date: formatGutterDate(asOf), week: pregnancyWeek(profile.due_date, asOf) },
  };
}
