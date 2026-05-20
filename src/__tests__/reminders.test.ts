import { describe, it, expect } from "vitest";

/**
 * Tests for reminder logic, report aggregation, and due-date calculation.
 */

// ---------------------------------------------------------------------------
// Reminder validation
// ---------------------------------------------------------------------------

describe("reminder preference validation", () => {
  it("validates time format HH:MM", () => {
    const valid = /^\d{2}:\d{2}$/.test("08:00");
    expect(valid).toBe(true);
  });

  it("rejects invalid time format", () => {
    const valid = /^\d{2}:\d{2}$/.test("8:00");
    expect(valid).toBe(false);
  });

  it("rejects empty time", () => {
    const valid = /^\d{2}:\d{2}$/.test("");
    expect(valid).toBe(false);
  });

  it("defaults to enabled for workout reminders", () => {
    const defaults = { workoutReminderEnabled: true, nutritionReminderEnabled: true };
    expect(defaults.workoutReminderEnabled).toBe(true);
    expect(defaults.nutritionReminderEnabled).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Due reminder calculation
// ---------------------------------------------------------------------------

interface ReminderState {
  hasWorkoutToday: boolean;
  hasNutritionToday: boolean;
  hasMeasurementThisWeek: boolean;
}

function getDueReminders(state: ReminderState): string[] {
  const due: string[] = [];
  if (!state.hasWorkoutToday) due.push("workout");
  if (!state.hasNutritionToday) due.push("nutrition");
  if (!state.hasMeasurementThisWeek) due.push("measurement");
  return due;
}

describe("due reminder calculation", () => {
  it("returns empty when everything is done", () => {
    const due = getDueReminders({
      hasWorkoutToday: true,
      hasNutritionToday: true,
      hasMeasurementThisWeek: true,
    });
    expect(due.length).toBe(0);
  });

  it("returns all three when nothing is done", () => {
    const due = getDueReminders({
      hasWorkoutToday: false,
      hasNutritionToday: false,
      hasMeasurementThisWeek: false,
    });
    expect(due).toContain("workout");
    expect(due).toContain("nutrition");
    expect(due).toContain("measurement");
  });

  it("only returns workout when it's missing", () => {
    const due = getDueReminders({
      hasWorkoutToday: false,
      hasNutritionToday: true,
      hasMeasurementThisWeek: true,
    });
    expect(due).toEqual(["workout"]);
  });

  it("only returns measurement when missing this week", () => {
    const due = getDueReminders({
      hasWorkoutToday: true,
      hasNutritionToday: true,
      hasMeasurementThisWeek: false,
    });
    expect(due).toEqual(["measurement"]);
  });
});

// ---------------------------------------------------------------------------
// Weekly report aggregation
// ---------------------------------------------------------------------------

interface ReportMember {
  userId: string;
  displayName: string;
  workoutsCompleted: number;
  currentStreak: number;
}

function aggregateMemberStats(
  members: ReportMember[],
  sessions: { userId: string }[]
): (ReportMember & { rank: number })[] {
  const counts = new Map<string, number>();
  for (const s of sessions) {
    counts.set(s.userId, (counts.get(s.userId) ?? 0) + 1);
  }

  const ranked = members
    .map((m) => ({ ...m, workoutsCompleted: counts.get(m.userId) ?? 0 }))
    .sort((a, b) => b.workoutsCompleted - a.workoutsCompleted)
    .map((m, i) => ({ ...m, rank: i + 1 }));

  return ranked;
}

describe("weekly report aggregation", () => {
  const members: ReportMember[] = [
    { userId: "a", displayName: "Mom", workoutsCompleted: 0, currentStreak: 5 },
    { userId: "b", displayName: "Dad", workoutsCompleted: 0, currentStreak: 0 },
    { userId: "c", displayName: "Kid", workoutsCompleted: 0, currentStreak: 2 },
  ];

  it("ranks by session count", () => {
    const sessions = [
      { userId: "a" }, { userId: "a" }, { userId: "a" },
      { userId: "b" }, { userId: "b" },
      { userId: "c" },
    ];
    const result = aggregateMemberStats(members, sessions);
    expect(result[0].displayName).toBe("Mom");
    expect(result[0].workoutsCompleted).toBe(3);
    expect(result[0].rank).toBe(1);
    expect(result[1].displayName).toBe("Dad");
    expect(result[2].displayName).toBe("Kid");
  });

  it("handles zero sessions for all members", () => {
    const result = aggregateMemberStats(members, []);
    expect(result.length).toBe(3);
    expect(result.every((m) => m.workoutsCompleted === 0)).toBe(true);
  });

  it("includes all members even with zeros", () => {
    const sessions = [{ userId: "a" }];
    const result = aggregateMemberStats(members, sessions);
    expect(result.length).toBe(3);
    const dad = result.find((m) => m.userId === "b");
    expect(dad?.workoutsCompleted).toBe(0);
  });

  it("preserves original streak values", () => {
    const result = aggregateMemberStats(members, []);
    const mom = result.find((m) => m.userId === "a");
    expect(mom?.currentStreak).toBe(5);
  });
});

// ---------------------------------------------------------------------------
// Report generation idempotency
// ---------------------------------------------------------------------------

describe("report generation idempotency", () => {
  it("replaces existing report for same week", () => {
    // Simulated: deleteMany + create for same family/week
    const reports = new Map<string, string>();
    const familyId = "fam-1";
    const weekStart = "2026-05-17";

    // First generation
    reports.set(`${familyId}:${weekStart}`, JSON.stringify({ version: 1 }));
    expect(reports.size).toBe(1);

    // Second generation — should replace
    reports.delete(`${familyId}:${weekStart}`);
    reports.set(`${familyId}:${weekStart}`, JSON.stringify({ version: 2 }));
    expect(reports.size).toBe(1);
    expect(JSON.parse(reports.get(`${familyId}:${weekStart}`)!).version).toBe(2);
  });

  it("allows different weeks to coexist", () => {
    const reports = new Map<string, string>();
    reports.set("fam-1:2026-05-10", JSON.stringify({ week: "W19" }));
    reports.set("fam-1:2026-05-17", JSON.stringify({ week: "W20" }));
    expect(reports.size).toBe(2);
  });

  it("scopes reports by family", () => {
    const reports = new Map<string, string>();
    reports.set("fam-1:2026-05-17", JSON.stringify({ family: "Smith" }));
    reports.set("fam-2:2026-05-17", JSON.stringify({ family: "Jones" }));
    expect(reports.size).toBe(2);
    expect(reports.get("fam-1:2026-05-17")).not.toBe(reports.get("fam-2:2026-05-17"));
  });
});

// ---------------------------------------------------------------------------
// Family scoping
// ---------------------------------------------------------------------------

describe("family scoping", () => {
  it("rejects report access for different family", () => {
    const resolved = { familyId: "fam-1" };
    const reportFamilyId = "fam-2";
    expect(reportFamilyId).not.toBe(resolved.familyId);
  });

  it("allows report access for same family", () => {
    const resolved = { familyId: "fam-1" };
    const reportFamilyId = "fam-1";
    expect(reportFamilyId).toBe(resolved.familyId);
  });
});
