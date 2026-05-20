import { prisma } from "@/lib/prisma";

export interface LeaderboardMember {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  completedSessions: number;
  rank: number;
}

export type LeaderboardPeriod = "week" | "month";

function getDateRange(period: LeaderboardPeriod): { from: Date; to: Date } {
  const now = new Date();
  const from = new Date(now);
  const to = new Date(now);
  to.setHours(23, 59, 59, 999);

  if (period === "week") {
    // Current calendar week (Sunday to today)
    const dayOfWeek = now.getDay(); // 0=Sun
    from.setDate(now.getDate() - dayOfWeek);
    from.setHours(0, 0, 0, 0);
  } else {
    // Current calendar month (1st to today)
    from.setDate(1);
    from.setHours(0, 0, 0, 0);
  }

  return { from, to };
}

export async function getLeaderboard(
  familyId: string,
  period: LeaderboardPeriod,
  activeUserId?: string
): Promise<{
  period: LeaderboardPeriod;
  range: { from: string; to: string };
  members: (LeaderboardMember & { isActiveProfile: boolean })[];
}> {
  const { from, to } = getDateRange(period);

  // Get all family members
  const members = await prisma.user.findMany({
    where: { familyId },
    select: { id: true, name: true, avatarUrl: true },
    orderBy: { name: "asc" },
  });

  // Count completed sessions per member in the period
  const counts = await prisma.workoutSession.groupBy({
    by: ["userId"],
    where: {
      userId: { in: members.map((m) => m.id) },
      status: "completed",
      completedAt: { gte: from, lte: to },
    },
    _count: { id: true },
  });

  // Build ranked list
  const countMap = new Map(counts.map((c) => [c.userId, c._count.id]));

  const ranked = members
    .map((m) => ({
      userId: m.id,
      displayName: m.name,
      avatarUrl: m.avatarUrl,
      completedSessions: countMap.get(m.id) ?? 0,
      rank: 0,
      isActiveProfile: m.id === activeUserId,
    }))
    .sort((a, b) => {
      if (b.completedSessions !== a.completedSessions) {
        return b.completedSessions - a.completedSessions;
      }
      return a.displayName.localeCompare(b.displayName);
    });

  // Assign ranks
  ranked.forEach((m, i) => {
    m.rank = i + 1;
  });

  return {
    period,
    range: { from: from.toISOString(), to: to.toISOString() },
    members: ranked,
  };
}
