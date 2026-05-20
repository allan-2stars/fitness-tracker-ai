import { resolveActiveUser } from "@/lib/active-profile";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
export const runtime = "nodejs";

export async function GET() {
  try {
    const resolved = await resolveActiveUser();
    const todayDow = new Date().getDay(); // 0=Sun, 6=Sat

    // Find a plan day for today assigned to this user or all members
    const planDay = await prisma.planDay.findFirst({
      where: {
        dayOfWeek: todayDow,
        plan: { familyId: resolved.familyId },
        OR: [
          { assignedUserId: resolved.effectiveUserId },
          { assignedUserId: null }, // assigned to all
        ],
      },
      include: {
        plan: { select: { name: true, difficultyLevel: true } },
        exercises: {
          orderBy: { sortOrder: "asc" },
          include: {
            exercise: true,
          },
        },
      },
      orderBy: { plan: { createdAt: "desc" } }, // newest plan
    });

    if (!planDay) {
      return NextResponse.json({
        workout: null,
        message: "No workout assigned for today. Ask your family admin to set up a plan.",
      });
    }

    return NextResponse.json({
      workout: {
        planName: planDay.plan.name,
        difficulty: planDay.plan.difficultyLevel,
        exercises: planDay.exercises.map((pde) => ({
          planDayExerciseId: pde.id,
          exerciseId: pde.exercise.id,
          name: pde.exercise.name,
          description: pde.exercise.description,
          category: pde.exercise.category,
          imageGifUrl: pde.exercise.imageGifUrl,
          targetSets: pde.sets,
          targetReps: pde.reps,
          targetDurationSec: pde.durationSec,
          sortOrder: pde.sortOrder,
        })),
      },
    });
  } catch (error) {
    if (error instanceof Error && error.message === "Not authenticated") {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    console.error("Today workout error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
