// The Phase 6 regression requirement:
//
//   "timeline screen dates must be identical to /dev/timeline engine output for
//    the same profile — add a test."
//
// /dev/timeline is a JSON dump of buildTimeline for a hardcoded profile, so
// asserting the screen's rows against buildTimeline output for that same profile
// IS asserting them against /dev/timeline. The profile below is copied from
// app/dev/timeline/page.tsx - the playbook's hand-verification case.
//
// This is the test that stops the screen and the engine diverging later. It is
// deliberately not a browser assertion: the row model is a pure function, so the
// check costs milliseconds and runs on every commit.

import { describe, expect, it } from "vitest";
import { buildTimeline, keyDate } from "@/lib/timeline";
import { IntakeProfile as IntakeProfileSchema, TimelineResponse } from "@/lib/schemas";
import type { IntakeProfile } from "@/lib/schemas";
import {
  chipFor,
  dateNoteFor,
  dotFor,
  formatGutterDate,
  formatLongDate,
  pregnancyWeek,
  metaLineFor,
  stateFor,
  termToShow,
  toRow,
  toView,
  DO_NEXT_LIMIT,
  railGapPx,
  gapLabelFor,
  withRailGaps,
  RAIL_GAP_MAX_PX,
} from "@/lib/ui/timeline-rows";
import type { TimelineRow } from "@/lib/ui/timeline-rows";

/** Copied verbatim from app/dev/timeline/page.tsx. */
const PROFILE: IntakeProfile = {
  due_date: "2026-11-15",
  bundesland: "hessen",
  city: "Frankfurt am Main",
  employment_status: "employed",
  insurance: "gkv",
  nationalities: ["India", "India"],
  marital_status: "unmarried",
  first_child: true,
};

/** Pinned, because a test that reads the clock measures the day it ran. */
const TODAY = "2026-10-04";
const BIRTH = "2026-11-09";
/**
 * A birth is recorded AFTER it happens, so the birth cases pin a today that
 * follows it. The first version of this ran the birth case against TODAY, five
 * weeks before the birth it had supposedly recorded - the assertions still held,
 * because they are about date propagation, but the fixture described a situation
 * that cannot occur and would have misled anyone reading it next.
 */
const TODAY_AFTER_BIRTH = "2026-11-10";

describe("the profile the engine is verified against is valid", () => {
  it("parses as an IntakeProfile", () => {
    // Guards every assertion below: a profile the schema rejects would make the
    // engine's own behaviour undefined.
    expect(IntakeProfileSchema.safeParse(PROFILE).success).toBe(true);
  });
});

describe("engine output satisfies the wire contract", () => {
  it("buildTimeline output parses as TimelineResponse", () => {
    // The screen renders from JSON that crossed /api/timeline. If the engine's
    // shape and the wire schema drift, this fails here rather than in a browser.
    const parsed = TimelineResponse.safeParse(buildTimeline(PROFILE, { today: TODAY }));
    expect(parsed.success).toBe(true);
  });

  it("holds for a recorded birth too", () => {
    const withBirth = { ...PROFILE, birth_date: BIRTH };
    expect(
      TimelineResponse.safeParse(buildTimeline(withBirth, { today: TODAY_AFTER_BIRTH })).success,
    ).toBe(true);
  });
});

describe("screen dates are identical to engine dates", () => {
  const cases: Array<{ label: string; profile: IntakeProfile; today: string }> = [
    { label: "due date only", profile: PROFILE, today: TODAY },
    {
      label: "birth recorded",
      profile: { ...PROFILE, birth_date: BIRTH },
      today: TODAY_AFTER_BIRTH,
    },
  ];

  for (const { label, profile, today } of cases) {
    describe(label, () => {
      const timeline = buildTimeline(profile, { today });

      it("produces rows at all, so the assertions below are not vacuous", () => {
        expect(timeline.items.length).toBeGreaterThan(5);
      });

      it("renders exactly one row per engine item, no drops and no duplicates", () => {
        const view = toView(
          TimelineResponse.parse(timeline),
          profile,
        );
        const rowIds = [...view.before, ...view.after].map((r) => r.id).sort();
        const itemIds = timeline.items.map((i) => i.id).sort();
        expect(rowIds).toEqual(itemIds);
      });

      it.each(timeline.items.map((i) => [i.id, i] as const))(
        "%s: the gutter ISO is the engine's keyDate",
        (_id, item) => {
          expect(toRow(item, timeline.as_of).iso).toBe(keyDate(item));
        },
      );

      it.each(timeline.items.map((i) => [i.id, i] as const))(
        "%s: the displayed date formats that same ISO, with no timezone drift",
        (_id, item) => {
          const row = toRow(item, timeline.as_of);
          const [, m, d] = row.iso.split("-");
          // Rebuilt from the ISO parts independently of the formatter under test.
          const expected = `${Number(d)} ${
            ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][Number(m) - 1]
          }`;
          expect(row.date).toBe(expected);
        },
      );
    });
  }

  it("the birth moves the rows by exactly the days the engine says", () => {
    // Ties the screen to the engine across a profile change, which is what
    // /birth will render in stage C.
    const before = buildTimeline(PROFILE, { today: TODAY });
    const after = buildTimeline({ ...PROFILE, birth_date: BIRTH }, { today: TODAY });
    const beforeRows = new Map(before.items.map((i) => [i.id, toRow(i, before.as_of)]));

    let moved = 0;
    for (const item of after.items) {
      const prev = beforeRows.get(item.id);
      if (!prev) continue;
      const row = toRow(item, after.as_of);
      if (row.iso !== prev.iso) moved += 1;
      // Whatever the row shows must equal what the engine computed, moved or not.
      expect(row.iso).toBe(keyDate(item));
    }
    expect(moved).toBeGreaterThan(0);
  });
});

describe("formatGutterDate does not go through Date()", () => {
  it.each([
    ["2026-01-01", "1 Jan"],
    ["2026-11-09", "9 Nov"],
    ["2026-12-31", "31 Dec"],
    ["2027-03-07", "7 Mar"],
  ])("%s renders as %s", (iso, expected) => {
    expect(formatGutterDate(iso)).toBe(expected);
  });

  it("renders the first of the month as the first, not the last of the previous one", () => {
    // The trap this avoids: `new Date("2026-01-01")` is midnight UTC, and in any
    // timezone west of UTC `getDate()` returns 31 December. A date gutter that
    // silently shifts a deadline by a day is the worst defect this screen could
    // have, and it would only appear for users in some timezones.
    expect(formatGutterDate("2026-01-01")).toBe("1 Jan");
    expect(formatLongDate("2026-01-01")).toBe("1 January");
  });
});

describe("pregnancyWeek", () => {
  it("puts the due date at the end of week 40", () => {
    expect(pregnancyWeek("2026-11-15", "2026-11-15")).toBe(40);
  });

  it("counts back a week at a time", () => {
    expect(pregnancyWeek("2026-11-15", "2026-11-08")).toBe(39);
    expect(pregnancyWeek("2026-11-15", "2026-10-04")).toBe(34);
  });

  it("returns null where a number would be noise rather than state", () => {
    expect(pregnancyWeek("2026-11-15", "2025-01-01")).toBeNull();
    expect(pregnancyWeek("2026-11-15", "2027-06-01")).toBeNull();
  });
});

describe("chips carry a number, never an exclamation mark", () => {
  const base = buildTimeline(PROFILE, { today: TODAY }).items[0];

  it("gives an overdue item a red chip reading how late it is", () => {
    const chip = chipFor({ ...base, status: "overdue", days_until_deadline: -3 });
    expect(chip).toEqual({ kind: "stop", text: "was due 3 days ago" });
  });

  it("singularises one day", () => {
    expect(chipFor({ ...base, status: "overdue", days_until_deadline: -1 })?.text).toBe(
      "was due 1 day ago",
    );
    expect(chipFor({ ...base, status: "urgent", days_until_deadline: 1 })?.text).toBe("in 1 day");
  });

  it("gives an urgent item an amber chip with the day count", () => {
    expect(chipFor({ ...base, status: "urgent", days_until_deadline: 9 })).toEqual({
      kind: "warn",
      text: "in 9 days",
    });
  });

  it("says due today rather than in 0 days", () => {
    expect(chipFor({ ...base, status: "urgent", days_until_deadline: 0 })?.text).toBe("due today");
  });

  it("gives an UPCOMING item no chip, even with a deadline inside fourteen days", () => {
    // status.ts ranks upcoming above urgent precisely so that Standesamt
    // registration does not show an amber countdown a week before the birth.
    // A chip driven by the day count instead of the status would undo that and
    // alarm a pregnant person about a deadline she cannot act on yet.
    expect(chipFor({ ...base, status: "upcoming", days_until_deadline: 7 })).toBeNull();
  });

  it("gives current and past items no chip", () => {
    expect(chipFor({ ...base, status: "current", days_until_deadline: undefined })).toBeNull();
    expect(chipFor({ ...base, status: "past", days_until_deadline: undefined })).toBeNull();
  });

  it("never renders an exclamation mark or the word urgent", () => {
    for (const status of ["overdue", "urgent"] as const) {
      for (const days of [-30, -1, 0, 1, 14]) {
        const text = chipFor({ ...base, status, days_until_deadline: days })?.text ?? "";
        expect(text).not.toContain("!");
        expect(text.toLowerCase()).not.toContain("urgent");
      }
    }
  });
});

describe("dots, borders and the estimated state", () => {
  const base = buildTimeline(PROFILE, { today: TODAY }).items[0];

  it("hollows the dot for an estimated date and fills it for a confirmed one", () => {
    expect(dotFor({ ...base, certainty: "estimated", status: "upcoming" })).toBe("hollow");
    expect(dotFor({ ...base, certainty: "confirmed", status: "upcoming" })).toBe("filled");
  });

  it("gives the engine's `past` status the grey treatment whatever its certainty", () => {
    // ADR-072: `past` is the engine's state for a rule with NO deadline whose
    // window has opened, and all twelve rules carry one - so no profile can
    // currently produce it. These two lines assert the mapping, which is all
    // they ever asserted; what they must not be mistaken for is coverage of the
    // DONE state, which is a profile fact and is tested below against rows a
    // real profile produces.
    expect(dotFor({ ...base, status: "past", certainty: "estimated" })).toBe("done");
    expect(stateFor({ ...base, status: "past" })).toBe("done");
  });

  it("gives only the current item the bordered card", () => {
    expect(stateFor({ ...base, status: "current" })).toBe("current");
    for (const status of ["urgent", "overdue", "upcoming"] as const) {
      expect(stateFor({ ...base, status })).toBe("plain");
    }
  });

  it("notes est. on an estimated row in the current year and the year otherwise", () => {
    const estThisYear = { ...base, certainty: "estimated" as const, window_open: "2026-12-01" };
    expect(dateNoteFor({ ...estThisYear, deadline: undefined }, "2026-10-04")).toBe("est.");
    const nextYear = { ...base, certainty: "estimated" as const, window_open: "2027-11-15" };
    expect(dateNoteFor({ ...nextYear, deadline: undefined }, "2026-10-04")).toBe("2027");
  });
});

describe("the view as a whole", () => {
  const timeline = TimelineResponse.parse(buildTimeline(PROFILE, { today: TODAY }));
  const view = toView(timeline, PROFILE);

  it("splits rows on the engine's as_of, not on a fresh clock reading", () => {
    for (const row of view.before) expect(row.iso < timeline.as_of).toBe(true);
    for (const row of view.after) expect(row.iso >= timeline.as_of).toBe(true);
    expect(view.before.length + view.after.length).toBe(timeline.items.length);
  });

  // Found on a real phone, 2026-11-14: the gutter read 14 Jan -> 13 May ->
  // 20 May -> 13 May. The engine sorts by window_open; the gutter renders
  // keyDate (deadline ?? window_open). When those disagree, the one column a
  // parent actually reads runs backwards. A deadline timeline may not do that.
  it("renders the gutter dates in chronological order", () => {
    const seen = [...view.before, ...view.after].map((r) => r.iso);
    const sorted = [...seen].sort();
    expect(seen).toEqual(sorted);
  });

  it("orders rows the same way for a profile whose windows and deadlines disagree", () => {
    // due 2027-07-01 from today: four backward jumps before the fix.
    const far: IntakeProfile = { ...PROFILE, due_date: "2027-07-01", birth_date: undefined };
    const v = toView(TimelineResponse.parse(buildTimeline(far, { today: TODAY })), far);
    const seen = [...v.before, ...v.after].map((r) => r.iso);
    expect(seen).toEqual([...seen].sort());
    expect(seen.length).toBe(12);
  });

  it("breaks ties on id so equal dates never reorder between runs", () => {
    const seen = [...view.before, ...view.after];
    for (let i = 1; i < seen.length; i++) {
      if (seen[i].iso === seen[i - 1].iso) {
        expect(seen[i - 1].id.localeCompare(seen[i].id)).toBeLessThan(0);
      }
    }
  });

  it("shows at most three actions in the do-next card", () => {
    expect(view.doNext.length).toBeLessThanOrEqual(DO_NEXT_LIMIT);
  });

  it("names both tracks for two Indian passports", () => {
    expect(view.header.profileLine).toContain("Indian consulate");
    expect(view.header.profileLine).toContain("Hessen");
  });

  it("drops the consular track when neither parent is Indian", () => {
    const german = { ...PROFILE, nationalities: ["Germany", "Germany"] as [string, string] };
    const v = toView(TimelineResponse.parse(buildTimeline(german, { today: TODAY })), german);
    expect(v.header.profileLine).not.toContain("Indian consulate");
  });

  it("keeps the due date visible after the birth is recorded", () => {
    // Human ruling, 2026-11-06: show both. Every pre-birth item is still
    // anchored to the due date, so replacing it hides what those rows count
    // from.
    const withBirth = { ...PROFILE, birth_date: BIRTH };
    const v = toView(
      TimelineResponse.parse(buildTimeline(withBirth, { today: TODAY_AFTER_BIRTH })),
      withBirth,
    );
    expect(v.header.dueDate).toBe("15 November");
    expect(v.header.birthDate).toBe("9 November");
  });

  it("reports no birth date before one is recorded", () => {
    expect(view.header.birthDate).toBeNull();
  });

  it("every metadata line says what the date is counted from", () => {
    // design-system.md rule 1: nothing on screen without provenance.
    for (const row of [...view.before, ...view.after]) {
      expect(row.metaLine).toMatch(/counted from (your due date|the birth)/);
    }
  });
});

describe("the German term is shown only when the title does not already carry it", () => {
  it("drops a term the English title already contains", () => {
    // "Register the birth at the Standesamt" + term_de "Standesamt" rendered as
    // "...at the Standesamt Standesamt" on both the timeline and the item page.
    expect(termToShow("Register the birth at the Standesamt", "Standesamt")).toBeNull();
  });

  it("keeps a term the title does not contain", () => {
    expect(termToShow("Start looking for a midwife", "Hebamme")).toBe("Hebamme");
  });

  it("returns null when a rule has no German term, as consular rules do not", () => {
    expect(termToShow("Register the birth with the consulate", undefined)).toBeNull();
  });

  it.each(
    buildTimeline(PROFILE, { today: TODAY }).items.map((i) => [i.id, i] as const),
  )("%s never renders its German term twice", (_id, item) => {
    const shown = termToShow(item.title_en, item.term_de);
    if (shown !== null) expect(item.title_en).not.toContain(shown);
  });
});

// ---------------------------------------------------------------------------
// The done state — ADR-072
// ---------------------------------------------------------------------------
//
// This block exists because of how the state it covers was specified and lost.
//
// design-system.md §5 and the PRD both describe a greyed, finished item. It was
// implemented, it was unit tested, and no profile could ever produce it: the
// implementation keyed off the engine's `past` status, which `deriveStatus`
// returns only for a rule with no deadline, and all twelve rules have one. The
// old tests passed because they asserted the RENDERER HANDLES the state, by
// handing it a status the engine never emits.
//
// So every assertion below starts from a real engine timeline and a real
// profile, and asks whether the state OCCURS. The human ruling: "done" is
// user-completed, not time-elapsed; an item whose deadline passed without
// completion is overdue, which already exists and is correct.
describe("an item the reader marked done", () => {
  const timeline = TimelineResponse.parse(buildTimeline(PROFILE, { today: TODAY }));
  const plain = toView(timeline, PROFILE);

  // Chosen from the engine's own output, not invented: at this TODAY the midwife
  // search is overdue, carries a chip and sits in the do-next card, so every
  // part of the treatment has something to act on.
  const SUBJECT = "hebamme_search_start";
  const done = toView(timeline, PROFILE, [SUBJECT]);

  const rowIn = (view: typeof plain, id: string) =>
    [...view.before, ...view.after].find((r) => r.id === id);

  it("is produced by a real profile and a real engine timeline", () => {
    // The assertion the old test should have made: the state OCCURS.
    expect(rowIn(plain, SUBJECT)?.state).not.toBe("done");
    expect(rowIn(done, SUBJECT)?.state).toBe("done");
    expect(rowIn(done, SUBJECT)?.done).toBe(true);
  });

  it("greys the row and takes the done dot", () => {
    expect(rowIn(done, SUBJECT)?.dot).toBe("done");
  });

  it("drops the countdown chip it had a moment ago", () => {
    // The load-bearing one. "was due 126 days ago" on a step the parent has
    // just told us they finished is the product arguing with them.
    expect(rowIn(plain, SUBJECT)?.chip?.text).toContain("was due");
    expect(rowIn(done, SUBJECT)?.chip).toBeNull();
  });

  it("says Marked done, in the reader's voice, as the mockup does", () => {
    expect(rowIn(done, SUBJECT)?.metaLine.startsWith("Marked done")).toBe(true);
  });

  it("still says what the date is counted from", () => {
    // design-system rule 1 holds for a done row too: the date is still on
    // screen, so it still has to carry its provenance.
    for (const row of [...done.before, ...done.after]) {
      expect(row.metaLine).toMatch(/counted from (your due date|the birth)/);
    }
  });

  it("keeps an estimated date labelled estimated", () => {
    const estimated = "standesamt_birth_registration";
    expect(rowIn(plain, estimated)?.estimated).toBe(true);
    const v = toView(timeline, PROFILE, [estimated]);
    expect(rowIn(v, estimated)?.estimated).toBe(true);
    expect(rowIn(v, estimated)?.metaLine).toContain("estimated");
    expect(rowIn(v, estimated)?.dateNote).toBe("est.");
  });

  it("does not move the date, the gutter note or the row's place in the timeline", () => {
    const before = rowIn(plain, SUBJECT);
    const after = rowIn(done, SUBJECT);
    expect(after?.iso).toBe(before?.iso);
    expect(after?.date).toBe(before?.date);
    expect(after?.dateNote).toBe(before?.dateNote);
    expect(done.before.map((r) => r.id)).toEqual(plain.before.map((r) => r.id));
    expect(done.after.map((r) => r.id)).toEqual(plain.after.map((r) => r.id));
  });

  it("leaves every other row untouched", () => {
    const others = (view: typeof plain) =>
      [...view.before, ...view.after].filter((r) => r.id !== SUBJECT);
    expect(others(done)).toEqual(others(plain));
  });

  it("drops out of the do-next card, and the next real action takes its place", () => {
    expect(plain.doNext.map((r) => r.id)).toContain(SUBJECT);
    expect(done.doNext.map((r) => r.id)).not.toContain(SUBJECT);
    // Still three: the card is a queue, not a list of what is left over.
    expect(done.doNext.length).toBe(DO_NEXT_LIMIT);
    expect(done.doNext.map((r) => r.id)).toContain("hospital_registration");
  });

  it("empties the do-next card when everything in it is done", () => {
    const all = [...plain.doNext.map((r) => r.id), "hospital_registration"];
    const v = toView(timeline, PROFILE, all);
    expect(v.doNext.map((r) => r.id)).not.toContain("hospital_registration");
  });

  it("turns a current item's bordered card into the done treatment", () => {
    const current = [...plain.before, ...plain.after].find((r) => r.state === "current");
    expect(current).toBeDefined();
    const v = toView(timeline, PROFILE, [current!.id]);
    expect(rowIn(v, current!.id)?.state).toBe("done");
  });

  it("ignores an id that matches no item", () => {
    const v = toView(timeline, PROFILE, ["a_rule_that_no_longer_exists"]);
    expect(v.doNext).toEqual(plain.doNext);
    expect([...v.before, ...v.after]).toEqual([...plain.before, ...plain.after]);
  });

  it("changes nothing when the list is empty, which is every reader on day one", () => {
    expect(toView(timeline, PROFILE, [])).toEqual(plain);
  });

  it("marks every item done without the screen losing a row", () => {
    const every = timeline.items.map((i) => i.id);
    const v = toView(timeline, PROFILE, every);
    expect(v.before.length + v.after.length).toBe(timeline.items.length);
    expect(v.doNext).toEqual([]);
    for (const row of [...v.before, ...v.after]) {
      expect(row.state).toBe("done");
      expect(row.chip).toBeNull();
    }
  });

  it("is what the row model reports, not something the engine was asked to produce", () => {
    // The ruling: deriveStatus stays untouched and knows nothing about done.
    // Same engine response, two different views - so the status the engine
    // returned is unchanged under the grey treatment.
    for (const item of timeline.items) {
      expect(toRow(item, timeline.as_of, true).state).toBe("done");
      expect(toRow(item, timeline.as_of, false).state).toBe(stateFor(item));
    }
  });
});

// ---------------------------------------------------------------------------
// The rail measures time — design pass 2026-11-24, ADR-089
// ---------------------------------------------------------------------------

/** A bare row, because these functions only ever read `iso`. */
const railRow = (id: string, iso: string): TimelineRow => ({
  id,
  iso,
  date: formatGutterDate(iso),
  dateNote: "",
  dot: "filled",
  title_en: id,
  metaLine: "",
  chip: null,
  state: "plain",
  estimated: false,
  consular: false,
  done: false,
});

describe("the rail measures time", () => {
  it("gives adjacent days no extra space, so a cluster stays a cluster", () => {
    expect(railGapPx(0)).toBe(0);
    expect(railGapPx(1)).toBe(0);
  });

  it("keeps a week, a month and a quarter visibly different", () => {
    expect(railGapPx(7)).toBe(16);
    expect(railGapPx(30)).toBe(45);
    expect(railGapPx(90)).toBe(85);
  });

  it("caps the long tail rather than drawing a screen of empty paper", () => {
    expect(railGapPx(365)).toBe(RAIL_GAP_MAX_PX);
    expect(railGapPx(4000)).toBe(RAIL_GAP_MAX_PX);
  });

  it("never pulls a row upward, whatever it is handed", () => {
    expect(railGapPx(-10)).toBe(0);
    expect(railGapPx(Number.NaN)).toBe(0);
  });

  it("is monotonic, so a longer wait is never drawn closer", () => {
    // The control for this section (rule 16). Several assertions above would be
    // satisfied by an implementation that returned a constant, or one that had
    // lost its curve; neither can satisfy this one AND the cluster case.
    let prev = -1;
    for (const days of [0, 1, 2, 5, 10, 20, 40, 80, 160, 320, 640]) {
      const px = railGapPx(days);
      expect(px, `days=${days}`).toBeGreaterThanOrEqual(prev);
      prev = px;
    }
    expect(railGapPx(2)).toBeGreaterThan(railGapPx(1));
    expect(railGapPx(90)).toBeGreaterThan(railGapPx(30));
  });

  it("labels only the gaps big enough to need one", () => {
    expect(gapLabelFor(0)).toBeNull();
    expect(gapLabelFor(27)).toBeNull();
    expect(gapLabelFor(28)).toBe("4 weeks");
  });

  it("turns from weeks to months at 60 days, and has no unreachable singular", () => {
    expect(gapLabelFor(59)).toBe("8 weeks");
    expect(gapLabelFor(60)).toBe("2 months");
    // There is deliberately no "1 month" branch: the weeks arm covers every
    // interval below 60 days. If this starts failing the thresholds have moved
    // and the wording needs a singular form again.
    const labels = Array.from({ length: 400 }, (_, d) => gapLabelFor(d));
    expect(labels).not.toContain("1 month");
    expect(labels).not.toContain("1 months");
  });

  it("says the number the cap hides", () => {
    // The eleven-month wait for the newborn's passport draws AT the cap, so the
    // label is the only thing left carrying the real interval.
    expect(railGapPx(335)).toBe(RAIL_GAP_MAX_PX);
    expect(gapLabelFor(335)).toBe("11 months");
  });

  it("measures each row from the one above it, and the first from nothing", () => {
    const rows = withRailGaps([
      railRow("a", "2026-10-01"),
      railRow("b", "2026-10-02"),
      railRow("c", "2026-10-31"),
    ]);
    expect(rows[0].gap).toBeUndefined();
    expect(rows[1].gap).toEqual({ px: railGapPx(1), label: null });
    expect(rows[2].gap).toEqual({ px: railGapPx(29), label: "4 weeks" });
  });

  it("survives the degenerate lists", () => {
    expect(withRailGaps([])).toEqual([]);
    expect(withRailGaps([railRow("a", "2026-10-01")])[0].gap).toBeUndefined();
  });

  it("does not mutate the rows it was given", () => {
    const rows = [railRow("a", "2026-10-01"), railRow("b", "2026-12-01")];
    withRailGaps(rows);
    expect(rows[1].gap).toBeUndefined();
  });

  it("puts gaps on both rails of a real timeline and none on the do-next card", () => {
    const view = toView(TimelineResponse.parse(buildTimeline(PROFILE, { today: TODAY })), PROFILE);
    for (const rail of [view.before, view.after]) {
      if (rail.length === 0) continue;
      expect(rail[0].gap).toBeUndefined();
      for (const row of rail.slice(1)) expect(row.gap, row.id).toBeDefined();
    }
    // The card is a card, not a rail: a gap there would space three actions
    // apart by how far apart their deadlines happen to be.
    for (const row of view.doNext) expect(row.gap, row.id).toBeUndefined();
  });

  it("measures the two rails separately, not across the today band", () => {
    const view = toView(TimelineResponse.parse(buildTimeline(PROFILE, { today: TODAY })), PROFILE);
    // If `after` were measured from the last row of `before`, its first row
    // would carry a gap - putting that distance on the wrong side of the band.
    expect(view.after[0]?.gap).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// Whether the reader can act on this yet — added 2026-11-24
// ---------------------------------------------------------------------------
//
// A human looked at the running timeline and asked why two rows were in boxes.
// The answer was `.item.current`, which means "the window is open" — a fact
// carried ONLY by a border, against design rule 1 (nothing on screen without
// provenance). Nothing in this suite noticed when the line changed, either:
// every row's metadata line was rewritten and 1065 tests stayed green.

/** The profile from that screenshot: week 14, two rows sharing 12 Apr 2027. */
const SCREENSHOT: IntakeProfile = { ...PROFILE, due_date: "2027-05-31" };
const SCREENSHOT_TODAY = "2026-11-24";

const lineFor = (id: string, profile = SCREENSHOT, today = SCREENSHOT_TODAY) => {
  const t = buildTimeline(profile, { today });
  const item = t.items.find((i) => i.id === id);
  expect(item, `${id} is not on this timeline`).toBeTruthy();
  return { line: metaLineFor(item!, t.as_of, "hessen"), iso: keyDate(item!) };
};

describe("the metadata line says whether the window is open", () => {
  it("distinguishes two rows that share a deadline but not a window", () => {
    // The exact pair that prompted the question. Same day in the gutter; one is
    // boxed and one is not, and until now nothing said why.
    const mutterschutz = lineFor("mutterschutz_notify_employer");
    const elternzeit = lineFor("elternzeit_notify_employer");

    expect(mutterschutz.iso, "the pair no longer shares a date").toBe(elternzeit.iso);
    expect(mutterschutz.line).toContain("Open now");
    expect(elternzeit.line).toContain("Opens 8 Feb 2027");
    // The control: if the label ever stops depending on the window, these two
    // lines become identical again and the screen goes back to explaining
    // nothing. Asserting them separately above would not catch that.
    expect(mutterschutz.line).not.toBe(elternzeit.line);
  });

  it("names the year when the window opens in another one, and omits it otherwise", () => {
    expect(lineFor("elternzeit_notify_employer").line).toContain("Opens 8 Feb 2027");
    // Same item, read from inside 2027: the year is the gutter's convention and
    // would be noise on a date three weeks away.
    const sameYear = lineFor("elternzeit_notify_employer", SCREENSHOT, "2027-01-10");
    expect(sameYear.line).toContain("Opens 8 Feb");
    expect(sameYear.line).not.toContain("2027");
  });

  it("says Open now on an item whose deadline is still far off", () => {
    expect(lineFor("hebamme_search_start").line).toContain("Open now");
  });

  it("names no window date for an estimated item, because that date is an estimate too", () => {
    // Provenance control. A birth-anchored window is computed from the due date
    // until the birth is recorded, so `Opens 1 Jun` would assert a precision we
    // do not have. `counted from the birth` already says it cannot be open.
    const kindergeld = lineFor("kindergeld_application");
    expect(kindergeld.line).toContain("Estimated");
    expect(kindergeld.line).toContain("counted from the birth");
    expect(kindergeld.line).not.toContain("Opens");
  });

  it("stays silent on an overdue item, because the red chip carries it", () => {
    // "Open now" beside "was due 3 days ago" would soften a deadline, which §7
    // forbids. Measured against the fixture where these are genuinely overdue.
    const overdue = lineFor("mutterschutz_notify_employer", PROFILE, TODAY);
    expect(overdue.line).not.toContain("Open now");
    expect(overdue.line).not.toContain("Opens");
  });
});
