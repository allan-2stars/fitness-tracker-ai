import { describe, it, expect } from "vitest";

/**
 * Tests for leaderboard ranking logic.
 */

interface Member {
  userId: string;
  displayName: string;
  completedSessions: number;
}

function rankMembers(
  members: Member[],
  activeUserId?: string
): (Member & { rank: number; isActiveProfile: boolean })[] {
  const ranked = [...members]
    .sort((a, b) => {
      if (b.completedSessions !== a.completedSessions) {
        return b.completedSessions - a.completedSessions;
      }
      return a.displayName.localeCompare(b.displayName);
    })
    .map((m, i) => ({
      ...m,
      rank: i + 1,
      isActiveProfile: m.userId === activeUserId,
    }));

  return ranked;
}

function getWeekRange(): { from: Date; to: Date } {
  const now = new Date();
  const from = new Date(now);
  const dayOfWeek = now.getDay(); // 0=Sun
  from.setDate(now.getDate() - dayOfWeek);
  from.setHours(0, 0, 0, 0);
  const to = new Date(now);
  to.setHours(23, 59, 59, 999);
  return { from, to };
}

function getMonthRange(): { from: Date; to: Date } {
  const now = new Date();
  const from = new Date(now);
  from.setDate(1);
  from.setHours(0, 0, 0, 0);
  const to = new Date(now);
  to.setHours(23, 59, 59, 999);
  return { from, to };
}

describe("leaderboard ranking", () => {
  const family: Member[] = [
    { userId: "user-mom", displayName: "Mom", completedSessions: 5 },
    { userId: "user-dad", displayName: "Dad", completedSessions: 3 },
    { userId: "user-kid", displayName: "Kid", completedSessions: 0 },
  ];

  it("ranks by completedSessions descending", () => {
    const result = rankMembers(family);
    expect(result[0].rank).toBe(1);
    expect(result[0].displayName).toBe("Mom");
    expect(result[1].rank).toBe(2);
    expect(result[1].displayName).toBe("Dad");
    expect(result[2].rank).toBe(3);
    expect(result[2].displayName).toBe("Kid");
  });

  it("breaks ties by displayName ascending", () => {
    const tied: Member[] = [
      { userId: "b", displayName: "Zebra", completedSessions: 3 },
      { userId: "a", displayName: "Apple", completedSessions: 3 },
    ];
    const result = rankMembers(tied);
    expect(result[0].displayName).toBe("Apple");
    expect(result[1].displayName).toBe("Zebra");
  });

  it("highlights active profile", () => {
    const result = rankMembers(family, "user-kid");
    const kid = result.find((m) => m.userId === "user-kid");
    expect(kid?.isActiveProfile).toBe(true);
    const mom = result.find((m) => m.userId === "user-mom");
    expect(mom?.isActiveProfile).toBe(false);
  });

  it("includes zero-session members", () => {
    const result = rankMembers(family);
    const kid = result.find((m) => m.userId === "user-kid");
    expect(kid).toBeDefined();
    expect(kid?.completedSessions).toBe(0);
    expect(kid?.rank).toBe(3);
  });

  it("handles all-zero sessions", () => {
    const allZero: Member[] = [
      { userId: "a", displayName: "Alpha", completedSessions: 0 },
      { userId: "b", displayName: "Beta", completedSessions: 0 },
    ];
    const result = rankMembers(allZero);
    expect(result[0].rank).toBe(1);
    expect(result[0].displayName).toBe("Alpha");
    expect(result[1].rank).toBe(2);
  });

  it("handles single member", () => {
    const result = rankMembers([{ userId: "x", displayName: "Solo", completedSessions: 2 }], "x");
    expect(result.length).toBe(1);
    expect(result[0].rank).toBe(1);
    expect(result[0].isActiveProfile).toBe(true);
  });
});

describe("leaderboard period ranges", () => {
  it("weekly range starts on Sunday", () => {
    const range = getWeekRange();
    const fromDay = range.from.getDay();
    expect(fromDay).toBe(0); // Sunday
  });

  it("weekly range includes today", () => {
    const range = getWeekRange();
    const today = new Date();
    expect(range.from.getTime()).toBeLessThanOrEqual(today.getTime());
    expect(range.to.getTime()).toBeGreaterThanOrEqual(today.getTime());
  });

  it("monthly range starts on 1st", () => {
    const range = getMonthRange();
    expect(range.from.getDate()).toBe(1);
  });

  it("monthly range includes today", () => {
    const range = getMonthRange();
    const today = new Date();
    expect(range.from.getTime()).toBeLessThanOrEqual(today.getTime());
    expect(range.to.getTime()).toBeGreaterThanOrEqual(today.getTime());
  });
});
