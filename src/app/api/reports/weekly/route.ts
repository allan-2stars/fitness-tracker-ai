import { resolveActiveUser, requireAdmin } from "@/lib/active-profile";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { z } from "zod";

export const runtime = "nodejs";

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;

async function generateReportContent(familyId: string, weekStart: Date) {
  const weekEnd = new Date(weekStart.getTime() + WEEK - 1);
  weekEnd.setHours(23, 59, 59, 999);

  const members = await prisma.user.findMany({
    where: { familyId },
    select: { id: true, name: true },
  });

  // Workout sessions this week
  const sessions = await prisma.workoutSession.findMany({
    where: {
      user: { familyId },
      status: "completed",
      completedAt: { gte: weekStart, lte: weekEnd },
    },
    include: {
      user: { select: { name: true } },
      exercises: { include: { exercise: { select: { name: true } } } },
    },
    orderBy: { completedAt: "asc" },
  });

  // Streaks
  const streaks = await prisma.streak.findMany({
    where: { userId: { in: members.map((m) => m.id) } },
  });

  // Achievements earned this week
  const achievements = await prisma.achievement.findMany({
    where: {
      userId: { in: members.map((m) => m.id) },
      earnedAt: { gte: weekStart, lte: weekEnd },
    },
  });

  // Measurements
  const measurements = await prisma.measurementLog.findMany({
    where: {
      userId: { in: members.map((m) => m.id) },
      date: { gte: weekStart, lte: weekEnd },
    },
    orderBy: { date: "asc" },
  });

  // Nutrition
  const foodLogs = await prisma.foodLog.findMany({
    where: {
      userId: { in: members.map((m) => m.id) },
      date: { gte: weekStart, lte: weekEnd },
    },
    select: { userId: true, calories: true, protein: true, water: true },
  });

  // Per-member summaries
  const memberSummaries = members.map((m) => {
    const memberSessions = sessions.filter((s) => s.userId === m.id);
    const streak = streaks.find((s) => s.userId === m.id);
    const memberMeasurements = measurements.filter((me) => me.userId === m.id);
    const memberFood = foodLogs.filter((f) => f.userId === m.id);

    const totalCals = memberFood.reduce((sum, f) => sum + (f.calories ?? 0), 0);
    const totalProtein = memberFood.reduce((sum, f) => sum + (f.protein ?? 0), 0);
    const totalWater = memberFood.reduce((sum, f) => sum + (f.water ?? 0), 0);

    return {
      userId: m.id,
      displayName: m.name,
      workoutsCompleted: memberSessions.length,
      currentStreak: streak?.currentStreak ?? 0,
      longestStreak: streak?.longestStreak ?? 0,
      measurements: memberMeasurements.map((me) => ({
        date: me.date.toISOString(),
        weight: me.weight,
      })),
      avgWeight: memberMeasurements.length > 0
        ? Math.round((memberMeasurements.reduce((s, me) => s + (me.weight ?? 0), 0) / memberMeasurements.length) * 10) / 10
        : null,
      nutrition: {
        totalCalories: totalCals,
        totalProtein: Math.round(totalProtein * 10) / 10,
        totalWater: totalWater,
      },
    };
  });

  // Leaderboard
  const leaderboard = [...memberSummaries]
    .sort((a, b) => b.workoutsCompleted - a.workoutsCompleted)
    .map((m, i) => ({ ...m, rank: i + 1 }));

  // Total family stats
  const totalWorkouts = sessions.length;
  const totalExercises = sessions.reduce((sum, s) => sum + s.exercises.length, 0);
  const topAchiever = leaderboard[0];

  return {
    weekStart: weekStart.toISOString().split("T")[0],
    weekEnd: weekEnd.toISOString().split("T")[0],
    generatedAt: new Date().toISOString(),
    familyStats: {
      activeMembers: members.length,
      totalWorkouts,
      totalExercises,
      topAchiever: topAchiever
        ? { name: topAchiever.displayName, workouts: topAchiever.workoutsCompleted }
        : null,
    },
    achievementsEarned: achievements.map((a) => ({
      userId: a.userId,
      badge: a.badgeKey,
      earnedAt: a.earnedAt.toISOString(),
    })),
    members: memberSummaries,
    leaderboard: leaderboard.map((m) => ({
      rank: m.rank,
      displayName: m.displayName,
      workoutsCompleted: m.workoutsCompleted,
      currentStreak: m.currentStreak,
    })),
  };
}

// GET — retrieve latest weekly report
export async function GET(req: Request) {
  try {
    const resolved = await resolveActiveUser();
    const { searchParams } = new URL(req.url);
    const weekParam = searchParams.get("week"); // YYYY-WW

    let weekStart: Date;
    if (weekParam) {
      const [year, week] = weekParam.split("-W").map(Number);
      weekStart = new Date(Date.UTC(year, 0, 1 + (week - 1) * 7));
      // Adjust to nearest Sunday
      weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    } else {
      weekStart = new Date();
      weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    }
    weekStart.setHours(0, 0, 0, 0);

    // Check for existing report
    const existing = await prisma.weeklyReport.findFirst({
      where: { familyId: resolved.familyId, weekStart },
      orderBy: { generatedAt: "desc" },
    });

    if (existing) {
      return NextResponse.json({
        report: JSON.parse(existing.reportJson),
        cached: true,
        generatedAt: existing.generatedAt,
      });
    }

    return NextResponse.json({
      report: null,
      message: "No report generated for this week yet.",
      weekStart: weekStart.toISOString().split("T")[0],
    });
  } catch (error) {
    if (error instanceof Error && error.message === "Not authenticated") {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    console.error("Report fetch error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}

// POST — generate weekly report (admin only)
export async function POST() {
  try {
    const resolved = await requireAdmin();

    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    weekStart.setHours(0, 0, 0, 0);

    const reportJson = await generateReportContent(resolved.familyId, weekStart);

    // Idempotent upsert — one report per family per week
    await prisma.weeklyReport.deleteMany({
      where: { familyId: resolved.familyId, weekStart },
    });

    await prisma.weeklyReport.create({
      data: {
        familyId: resolved.familyId,
        weekStart,
        reportJson: JSON.stringify(reportJson),
      },
    });

    return NextResponse.json({ report: reportJson, cached: false }, { status: 201 });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "Not authenticated") return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
      if (error.message === "Admin access required") return NextResponse.json({ message: "Admin only" }, { status: 403 });
    }
    console.error("Report generate error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
