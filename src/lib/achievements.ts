import { prisma } from "@/lib/prisma";

// ---------------------------------------------------------------------------
// Badge definitions
// ---------------------------------------------------------------------------

interface BadgeRule {
  code: string;
  name: string;
  description: string;
  check: (userId: string) => Promise<boolean>;
}

const BADGES: BadgeRule[] = [
  {
    code: "FIRST_WORKOUT",
    name: "First Workout",
    description: "Complete your first workout session",
    check: async (userId) => {
      const count = await prisma.workoutSession.count({
        where: { userId, status: "completed" },
      });
      return count >= 1;
    },
  },
  {
    code: "THREE_DAY_STREAK",
    name: "3-Day Streak",
    description: "Work out 3 days in a row",
    check: async (userId) => {
      const streak = await prisma.streak.findUnique({ where: { userId } });
      return (streak?.currentStreak ?? 0) >= 3;
    },
  },
  {
    code: "SEVEN_DAY_STREAK",
    name: "7-Day Streak",
    description: "Work out 7 days in a row — a full week!",
    check: async (userId) => {
      const streak = await prisma.streak.findUnique({ where: { userId } });
      return (streak?.currentStreak ?? 0) >= 7;
    },
  },
  {
    code: "TEN_WORKOUTS",
    name: "10 Workouts",
    description: "Complete 10 workout sessions",
    check: async (userId) => {
      const count = await prisma.workoutSession.count({
        where: { userId, status: "completed" },
      });
      return count >= 10;
    },
  },
];

// ---------------------------------------------------------------------------
// Award achievements (eager, idempotent)
// ---------------------------------------------------------------------------

export interface AwardResult {
  badgeKey: string;
  name: string;
  description: string;
  isNew: boolean;
}

export async function awardAchievements(userId: string): Promise<AwardResult[]> {
  const results: AwardResult[] = [];

  for (const badge of BADGES) {
    const eligible = await badge.check(userId);
    if (!eligible) continue;

    // Idempotent via unique constraint on (userId, badgeKey)
    try {
      await prisma.achievement.create({
        data: { userId, badgeKey: badge.code },
      });
      results.push({
        badgeKey: badge.code,
        name: badge.name,
        description: badge.description,
        isNew: true,
      });
    } catch {
      // Already awarded — check if it exists
      const existing = await prisma.achievement.findUnique({
        where: { userId_badgeKey: { userId, badgeKey: badge.code } },
      });
      if (existing) {
        results.push({
          badgeKey: badge.code,
          name: badge.name,
          description: badge.description,
          isNew: false,
        });
      }
    }
  }

  return results;
}

// ---------------------------------------------------------------------------
// Backfill helper — recompute all achievements from existing data
// ---------------------------------------------------------------------------

export async function syncAchievementsForUser(userId: string): Promise<AwardResult[]> {
  const results: AwardResult[] = [];

  for (const badge of BADGES) {
    const eligible = await badge.check(userId);
    if (!eligible) continue;

    const existing = await prisma.achievement.findUnique({
      where: { userId_badgeKey: { userId, badgeKey: badge.code } },
    });

    if (!existing) {
      await prisma.achievement.create({
        data: { userId, badgeKey: badge.code },
      });
      results.push({
        badgeKey: badge.code,
        name: badge.name,
        description: badge.description,
        isNew: true,
      });
    } else {
      results.push({
        badgeKey: badge.code,
        name: badge.name,
        description: badge.description,
        isNew: false,
      });
    }
  }

  return results;
}
