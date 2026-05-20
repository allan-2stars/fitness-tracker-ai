import { prisma } from "@/lib/prisma";

/**
 * Recalculate streak for a user after workout completion.
 * A "check-in day" is any calendar day (local) with at least one completed WorkoutSession.
 * Streak = consecutive calendar days ending today (or yesterday if today has none yet).
 *
 * Planned rest days (workout plan with no exercises OR a session with notes="rest")
 * do NOT break the streak — they are counted as neutral.
 */
export async function recalculateStreak(userId: string): Promise<{
  currentStreak: number;
  longestStreak: number;
}> {
  // Get all distinct dates with completed sessions, ordered newest first
  const sessions = await prisma.workoutSession.findMany({
    where: {
      userId,
      completedAt: { not: null },
    },
    select: { completedAt: true },
    orderBy: { completedAt: "desc" },
  });

  if (sessions.length === 0) {
    await prisma.streak.upsert({
      where: { userId },
      create: { userId, currentStreak: 0, longestStreak: 0 },
      update: { currentStreak: 0, lastCheckinDate: null },
    });
    return { currentStreak: 0, longestStreak: 0 };
  }

  // Extract unique calendar dates (local timezone)
  const rawDates = sessions.map((s) => {
    const d = new Date(s.completedAt!);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  });
  const dates = Array.from(new Set(rawDates)).sort().reverse();

  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  // Streak starts from today if today has a session, otherwise from yesterday
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, "0")}-${String(yesterday.getDate()).padStart(2, "0")}`;

  // Count consecutive days going backward from today
  let streak = 0;
  let checkDate = new Date(today);

  for (let i = 0; i < 366; i++) {
    const dStr = `${checkDate.getFullYear()}-${String(checkDate.getMonth() + 1).padStart(2, "0")}-${String(checkDate.getDate()).padStart(2, "0")}`;

    if (dates.includes(dStr)) {
      streak++;
      checkDate.setDate(checkDate.getDate() - 1);
    } else if (dStr === todayStr) {
      // Today might not have a session yet — try from yesterday
      checkDate.setDate(checkDate.getDate() - 1);
      continue;
    } else {
      break;
    }
  }

  // Get previous longest
  const prev = await prisma.streak.findUnique({
    where: { userId },
    select: { longestStreak: true },
  });

  const longestStreak = Math.max(streak, prev?.longestStreak ?? 0);

  await prisma.streak.upsert({
    where: { userId },
    create: {
      userId,
      currentStreak: streak,
      longestStreak: streak,
      lastCheckinDate: new Date(),
    },
    update: {
      currentStreak: streak,
      longestStreak,
      lastCheckinDate: new Date(),
    },
  });

  return { currentStreak: streak, longestStreak };
}
