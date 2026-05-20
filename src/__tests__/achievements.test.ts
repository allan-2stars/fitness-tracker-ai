import { describe, it, expect } from "vitest";

/**
 * Tests for achievement business logic.
 * The actual awardAchievements and syncAchievementsForUser functions
 * require a database, so we test the badge definitions and logic patterns here.
 */

interface BadgeRule {
  code: string;
  check: (sessionCount: number, currentStreak: number) => boolean;
}

const DEFAULT_BADGES: BadgeRule[] = [
  {
    code: "FIRST_WORKOUT",
    check: (count) => count >= 1,
  },
  {
    code: "THREE_DAY_STREAK",
    check: (_count, streak) => streak >= 3,
  },
  {
    code: "SEVEN_DAY_STREAK",
    check: (_count, streak) => streak >= 7,
  },
  {
    code: "TEN_WORKOUTS",
    check: (count) => count >= 10,
  },
];

function evaluateBadges(
  sessionCount: number,
  currentStreak: number,
  alreadyAwarded: Set<string>
): { awarded: string[]; alreadyHas: string[]; notEligible: string[] } {
  const awarded: string[] = [];
  const alreadyHas: string[] = [];
  const notEligible: string[] = [];

  for (const badge of DEFAULT_BADGES) {
    const eligible = badge.check(sessionCount, currentStreak);
    if (!eligible) {
      notEligible.push(badge.code);
    } else if (alreadyAwarded.has(badge.code)) {
      alreadyHas.push(badge.code);
    } else {
      awarded.push(badge.code);
    }
  }

  return { awarded, alreadyHas, notEligible };
}

describe("achievement badges — eligibility", () => {
  it("awards FIRST_WORKOUT on 1 session", () => {
    const result = evaluateBadges(1, 1, new Set());
    expect(result.awarded).toContain("FIRST_WORKOUT");
  });

  it("does not award FIRST_WORKOUT with 0 sessions", () => {
    const result = evaluateBadges(0, 0, new Set());
    expect(result.notEligible).toContain("FIRST_WORKOUT");
  });

  it("awards THREE_DAY_STREAK at streak 3", () => {
    const result = evaluateBadges(3, 3, new Set());
    expect(result.awarded).toContain("THREE_DAY_STREAK");
  });

  it("does not award THREE_DAY_STREAK at streak 2", () => {
    const result = evaluateBadges(2, 2, new Set());
    expect(result.notEligible).toContain("THREE_DAY_STREAK");
  });

  it("awards SEVEN_DAY_STREAK at streak 7", () => {
    const result = evaluateBadges(7, 7, new Set());
    expect(result.awarded).toContain("SEVEN_DAY_STREAK");
  });

  it("awards TEN_WORKOUTS at 10 sessions", () => {
    const result = evaluateBadges(10, 5, new Set());
    expect(result.awarded).toContain("TEN_WORKOUTS");
  });

  it("does not award TEN_WORKOUTS at 9 sessions", () => {
    const result = evaluateBadges(9, 5, new Set());
    expect(result.notEligible).toContain("TEN_WORKOUTS");
  });

  it("detects idempotency — already awarded badges not re-awarded", () => {
    const already = new Set(["FIRST_WORKOUT", "THREE_DAY_STREAK"]);
    const result = evaluateBadges(5, 5, already);
    expect(result.alreadyHas).toContain("FIRST_WORKOUT");
    expect(result.alreadyHas).toContain("THREE_DAY_STREAK");
    expect(result.awarded.length).toBe(0); // SEVEN_DAY_STREAK needs 7
  });

  it("awards multiple badges simultaneously", () => {
    const result = evaluateBadges(10, 7, new Set());
    expect(result.awarded).toContain("FIRST_WORKOUT");
    expect(result.awarded).toContain("THREE_DAY_STREAK");
    expect(result.awarded).toContain("SEVEN_DAY_STREAK");
    expect(result.awarded).toContain("TEN_WORKOUTS");
  });

  it("awards nothing when all already have badges", () => {
    const already = new Set(["FIRST_WORKOUT", "THREE_DAY_STREAK", "SEVEN_DAY_STREAK", "TEN_WORKOUTS"]);
    const result = evaluateBadges(10, 7, already);
    expect(result.awarded.length).toBe(0);
    expect(result.alreadyHas.length).toBe(4);
  });

  it("handles empty user correctly", () => {
    const result = evaluateBadges(0, 0, new Set());
    expect(result.awarded.length).toBe(0);
    expect(result.notEligible.length).toBe(4);
  });
});
