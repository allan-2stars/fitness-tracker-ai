import { describe, it, expect } from "vitest";

/**
 * Unit tests for streak calculation logic.
 *
 * The recalculateStreak function queries the database,
 * so we test the algorithm in isolation here by extracting the core logic.
 */

interface StreakResult {
  currentStreak: number;
  longestStreak: number;
}

/**
 * Pure function version of streak calculation for testing.
 * @param dates - sorted unique date strings (YYYY-MM-DD), newest first
 * @param today - today's date string (YYYY-MM-DD)
 * @param prevLongest - previous longest streak
 */
function computeStreak(
  dates: string[],
  today: string,
  prevLongest: number
): StreakResult {
  if (dates.length === 0) return { currentStreak: 0, longestStreak: 0 };

  // Count consecutive days going backward from today
  let streak = 0;
  const todayDate = new Date(today);
  let checkDate = new Date(today);

  for (let i = 0; i < 366; i++) {
    const dStr = `${checkDate.getFullYear()}-${String(checkDate.getMonth() + 1).padStart(2, "0")}-${String(checkDate.getDate()).padStart(2, "0")}`;
    if (dates.includes(dStr)) {
      streak++;
      checkDate.setDate(checkDate.getDate() - 1);
    } else if (dStr === today) {
      // Today may not have a session yet — continue from yesterday
      checkDate.setDate(checkDate.getDate() - 1);
      continue;
    } else {
      break;
    }
  }

  return {
    currentStreak: streak,
    longestStreak: Math.max(streak, prevLongest),
  };
}

describe("computeStreak", () => {
  it("returns 0 for empty dates", () => {
    const result = computeStreak([], "2026-05-20", 0);
    expect(result.currentStreak).toBe(0);
    expect(result.longestStreak).toBe(0);
  });

  it("returns 1 for a single session today", () => {
    const result = computeStreak(["2026-05-20"], "2026-05-20", 0);
    expect(result.currentStreak).toBe(1);
  });

  it("returns 2 for sessions today and yesterday", () => {
    const result = computeStreak(
      ["2026-05-20", "2026-05-19"],
      "2026-05-20",
      0
    );
    expect(result.currentStreak).toBe(2);
  });

  it("returns 3 for three consecutive days", () => {
    const result = computeStreak(
      ["2026-05-20", "2026-05-19", "2026-05-18"],
      "2026-05-20",
      0
    );
    expect(result.currentStreak).toBe(3);
  });

  it("stops at gap — yesterday missing, but day before yesterday present", () => {
    // May 20 and May 18 present, but May 19 missing
    const result = computeStreak(
      ["2026-05-20", "2026-05-18"],
      "2026-05-20",
      0
    );
    expect(result.currentStreak).toBe(1); // Only today
  });

  it("allows today to be missing (hasn't worked out yet) but counts from yesterday", () => {
    const result = computeStreak(
      ["2026-05-19", "2026-05-18"],
      "2026-05-20", // today, no session
      0
    );
    expect(result.currentStreak).toBe(2);
  });

  it("preserves previous longest streak", () => {
    // Current streak is 1, but previous longest was 5
    const result = computeStreak(
      ["2026-05-20"],
      "2026-05-20",
      5
    );
    expect(result.currentStreak).toBe(1);
    expect(result.longestStreak).toBe(5);
  });

  it("surpasses previous longest streak", () => {
    const result = computeStreak(
      ["2026-05-20", "2026-05-19", "2026-05-18"],
      "2026-05-20",
      2
    );
    expect(result.currentStreak).toBe(3);
    expect(result.longestStreak).toBe(3);
  });

  it("handles 7-day streak (week milestone)", () => {
    const dates = [
      "2026-05-20", "2026-05-19", "2026-05-18", "2026-05-17",
      "2026-05-16", "2026-05-15", "2026-05-14",
    ];
    const result = computeStreak(dates, "2026-05-20", 0);
    expect(result.currentStreak).toBe(7);
  });

  it("handles 30-day streak", () => {
    const dates: string[] = [];
    const start = new Date("2026-05-20");
    for (let i = 0; i < 30; i++) {
      const d = new Date(start);
      d.setDate(d.getDate() - i);
      dates.push(
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
      );
    }
    const result = computeStreak(dates, "2026-05-20", 0);
    expect(result.currentStreak).toBe(30);
  });
});
