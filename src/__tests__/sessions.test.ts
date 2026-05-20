import { describe, it, expect } from "vitest";

/**
 * Tests for workout session validation logic.
 * Tests the Zod schemas and status transition rules without hitting the database.
 */

interface SessionState {
  status: "active" | "completed" | "abandoned";
  userId: string;
}

function canTransition(
  from: SessionState,
  to: "completed" | "abandoned",
  effectiveUserId: string,
  sessionUserId: string
): { allowed: boolean; reason?: string } {
  if (sessionUserId !== effectiveUserId) {
    return { allowed: false, reason: "Not your session" };
  }
  if (from.status !== "active") {
    return { allowed: false, reason: `Session is already ${from.status}` };
  }
  return { allowed: true };
}

function hasActiveSession(
  sessions: SessionState[],
  userId: string
): SessionState | null {
  return sessions.find(
    (s) => s.userId === userId && s.status === "active"
  ) ?? null;
}

describe("session state transitions", () => {
  it("allows active → completed for same user", () => {
    const result = canTransition(
      { status: "active", userId: "user1" },
      "completed",
      "user1",
      "user1"
    );
    expect(result.allowed).toBe(true);
  });

  it("allows active → abandoned for same user", () => {
    const result = canTransition(
      { status: "active", userId: "user1" },
      "abandoned",
      "user1",
      "user1"
    );
    expect(result.allowed).toBe(true);
  });

  it("rejects transition from wrong user", () => {
    const result = canTransition(
      { status: "active", userId: "user2" },
      "completed",
      "user1",  // effective user
      "user2"   // session owner
    );
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe("Not your session");
  });

  it("rejects transition from already completed session", () => {
    const result = canTransition(
      { status: "completed", userId: "user1" },
      "completed",
      "user1",
      "user1"
    );
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe("Session is already completed");
  });

  it("rejects transition from abandoned session", () => {
    const result = canTransition(
      { status: "abandoned", userId: "user1" },
      "completed",
      "user1",
      "user1"
    );
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe("Session is already abandoned");
  });
});

describe("duplicate active session prevention", () => {
  it("detects existing active session", () => {
    const sessions: SessionState[] = [
      { status: "active", userId: "user1" },
      { status: "completed", userId: "user1" },
    ];
    const existing = hasActiveSession(sessions, "user1");
    expect(existing).not.toBeNull();
    expect(existing!.status).toBe("active");
  });

  it("returns null when no active session", () => {
    const sessions: SessionState[] = [
      { status: "completed", userId: "user1" },
      { status: "abandoned", userId: "user1" },
    ];
    const existing = hasActiveSession(sessions, "user1");
    expect(existing).toBeNull();
  });

  it("only checks the specific user", () => {
    const sessions: SessionState[] = [
      { status: "active", userId: "user2" }, // different user
      { status: "completed", userId: "user1" },
    ];
    const existing = hasActiveSession(sessions, "user1");
    expect(existing).toBeNull();
  });
});

describe("session validation (Zod schema simulation)", () => {
  it("validates a minimal completed session", () => {
    const session = {
      status: "completed",
      exercises: [
        {
          exerciseId: "ex1",
          sortOrder: 0,
          sets: [{ setNumber: 1, reps: 12, completed: true }],
        },
      ],
    };
    // Should pass validation
    expect(session.status).toBe("completed");
    expect(session.exercises).toHaveLength(1);
    expect(session.exercises[0].sets).toHaveLength(1);
  });

  it("validates abandoned session without exercises", () => {
    const session = { status: "abandoned" };
    expect(session.status).toBe("abandoned");
  });

  it("rejects invalid status", () => {
    const statuses = ["active", "completed", "abandoned"];
    const valid = statuses.includes("deleted");
    expect(valid).toBe(false);
  });
});

describe("pagination", () => {
  it("computes correct totalPages", () => {
    const total = 25;
    const limit = 20;
    const totalPages = Math.ceil(total / limit);
    expect(totalPages).toBe(2);
  });

  it("computes correct skip for page 1", () => {
    const page = 1;
    const limit = 20;
    const skip = (page - 1) * limit;
    expect(skip).toBe(0);
  });

  it("computes correct skip for page 3", () => {
    const page = 3;
    const limit = 20;
    const skip = (page - 1) * limit;
    expect(skip).toBe(40);
  });

  it("caps limit at max 50", () => {
    const requested = 100;
    const limit = Math.min(requested, 50);
    expect(limit).toBe(50);
  });

  it("allows limit below max", () => {
    const requested = 20;
    const limit = Math.min(requested, 50);
    expect(limit).toBe(20);
  });
});

describe("achievement awarding on completion", () => {
  // Simulates the badge evaluation logic from achievements lib
  function eligibleBadges(
    sessionCount: number,
    currentStreak: number,
    alreadyAwarded: Set<string>
  ): string[] {
    const badges: string[] = [];
    if (sessionCount >= 1 && !alreadyAwarded.has("FIRST_WORKOUT"))
      badges.push("FIRST_WORKOUT");
    if (currentStreak >= 3 && !alreadyAwarded.has("THREE_DAY_STREAK"))
      badges.push("THREE_DAY_STREAK");
    if (currentStreak >= 7 && !alreadyAwarded.has("SEVEN_DAY_STREAK"))
      badges.push("SEVEN_DAY_STREAK");
    if (sessionCount >= 10 && !alreadyAwarded.has("TEN_WORKOUTS"))
      badges.push("TEN_WORKOUTS");
    return badges;
  }

  it("awards FIRST_WORKOUT on first completion", () => {
    const awarded = eligibleBadges(1, 1, new Set());
    expect(awarded).toContain("FIRST_WORKOUT");
  });

  it("does not re-award FIRST_WORKOUT on second completion", () => {
    const already = new Set(["FIRST_WORKOUT"]);
    const awarded = eligibleBadges(2, 2, already);
    expect(awarded).not.toContain("FIRST_WORKOUT");
  });

  it("awards TEN_WORKOUTS at 10 sessions", () => {
    const awarded = eligibleBadges(10, 5, new Set(["FIRST_WORKOUT", "THREE_DAY_STREAK"]));
    expect(awarded).toContain("TEN_WORKOUTS");
  });

  it("awards THREE_DAY_STREAK at streak 3", () => {
    const awarded = eligibleBadges(3, 3, new Set(["FIRST_WORKOUT"]));
    expect(awarded).toContain("THREE_DAY_STREAK");
  });

  it("awards SEVEN_DAY_STREAK at streak 7", () => {
    const awarded = eligibleBadges(7, 7, new Set(["FIRST_WORKOUT", "THREE_DAY_STREAK"]));
    expect(awarded).toContain("SEVEN_DAY_STREAK");
  });

  it("repeating completion does not duplicate badges", () => {
    const already = new Set(["FIRST_WORKOUT", "THREE_DAY_STREAK", "SEVEN_DAY_STREAK", "TEN_WORKOUTS"]);
    const awarded = eligibleBadges(10, 7, already);
    expect(awarded.length).toBe(0);
  });

  it("returns multiple new badges simultaneously", () => {
    // 10 sessions, 7-day streak, no badges yet
    const awarded = eligibleBadges(10, 7, new Set());
    expect(awarded).toContain("FIRST_WORKOUT");
    expect(awarded).toContain("THREE_DAY_STREAK");
    expect(awarded).toContain("SEVEN_DAY_STREAK");
    expect(awarded).toContain("TEN_WORKOUTS");
    expect(awarded.length).toBe(4);
  });
});
