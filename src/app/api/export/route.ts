import { resolveActiveUser } from "@/lib/active-profile";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
export const runtime = "nodejs";

export async function GET() {
  try {
    const resolved = await resolveActiveUser();

    const [family, users, exercises, plans, sessions, measurements, foodLogs, achievements, streaks] =
      await Promise.all([
        prisma.family.findUnique({
          where: { id: resolved.familyId },
          select: { id: true, name: true, createdAt: true },
        }),
        prisma.user.findMany({
          where: { familyId: resolved.familyId },
          select: {
            id: true, name: true, email: true, avatarUrl: true,
            role: true, difficultyLevel: true, fitnessGoal: true,
            createdAt: true, updatedAt: true,
          },
        }),
        prisma.exercise.findMany({
          where: { OR: [
            { isCustom: false },
            { familyId: resolved.familyId },
          ]},
          select: { id: true, name: true, description: true, category: true, difficulty: true, isCustom: true },
        }),
        prisma.workoutPlan.findMany({
          where: { familyId: resolved.familyId },
          include: {
            days: {
              include: { exercises: { include: { exercise: { select: { name: true } } } } },
            },
          },
        }),
        prisma.workoutSession.findMany({
          where: { user: { familyId: resolved.familyId } },
          include: {
            exercises: {
              include: {
                exercise: { select: { name: true } },
                sets: true,
              },
            },
          },
          orderBy: { startedAt: "desc" },
          take: 500,
        }),
        prisma.measurementLog.findMany({
          where: { user: { familyId: resolved.familyId } },
          orderBy: { date: "desc" },
          take: 500,
        }),
        prisma.foodLog.findMany({
          where: { user: { familyId: resolved.familyId } },
          orderBy: { date: "desc" },
          take: 500,
        }),
        prisma.achievement.findMany({
          where: { user: { familyId: resolved.familyId } },
        }),
        prisma.streak.findMany({
          where: { user: { familyId: resolved.familyId } },
        }),
      ]);

    const exportData = {
      exportedAt: new Date().toISOString(),
      family,
      users,
      exercises,
      workoutPlans: plans,
      workoutSessions: sessions,
      measurementLogs: measurements,
      foodLogs,
      achievements,
      streaks,
    };

    return NextResponse.json(exportData, {
      headers: {
        "Content-Disposition": `attachment; filename="fitness-pega-export-${new Date().toISOString().split("T")[0]}.json"`,
      },
    });
  } catch (error) {
    if (error instanceof Error && error.message === "Not authenticated") {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    console.error("Export error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
