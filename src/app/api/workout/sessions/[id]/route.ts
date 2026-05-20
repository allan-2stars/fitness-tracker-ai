import { resolveActiveUser } from "@/lib/active-profile";
import { prisma } from "@/lib/prisma";
import { recalculateStreak } from "@/lib/streaks";
import { awardAchievements } from "@/lib/achievements";
import { logAudit } from "@/lib/audit";
import { NextResponse } from "next/server";
import { z } from "zod";
export const runtime = "nodejs";

const setSchema = z.object({
  setNumber: z.number().int().min(1),
  reps: z.number().int().min(0).nullable().optional(),
  weight: z.number().min(0).nullable().optional(),
  durationSec: z.number().int().min(0).nullable().optional(),
  completed: z.boolean().default(false),
});

const exerciseEntrySchema = z.object({
  exerciseId: z.string().min(1),
  sortOrder: z.number().int().default(0),
  notes: z.string().max(500).nullable().optional(),
  sets: z.array(setSchema),
});

const updateSessionSchema = z.object({
  status: z.enum(["completed", "abandoned"]),
  completedAt: z.string().datetime().optional(),
  notes: z.string().max(1000).nullable().optional(),
  exercises: z.array(exerciseEntrySchema).optional(),
});

export async function PUT(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const resolved = await resolveActiveUser();
    const body = await req.json();
    const parsed = updateSessionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { message: "Validation error", errors: parsed.error.issues },
        { status: 400 }
      );
    }

    // Verify session exists and belongs to the effective user
    const session = await prisma.workoutSession.findUnique({
      where: { id: params.id },
      select: { userId: true, status: true },
    });

    if (!session) {
      return NextResponse.json({ message: "Session not found" }, { status: 404 });
    }

    if (session.userId !== resolved.effectiveUserId) {
      return NextResponse.json({ message: "Not your session" }, { status: 403 });
    }

    if (session.status !== "active") {
      return NextResponse.json(
        { message: "Session is already " + session.status },
        { status: 409 }
      );
    }

    const { status, completedAt, notes, exercises } = parsed.data;

    // If completing with exercises, create them
    const data: any = {
      status,
      notes: notes ?? undefined,
    };

    if (status === "completed") {
      data.completedAt = completedAt ? new Date(completedAt) : new Date();

      if (exercises && exercises.length > 0) {
        data.exercises = {
          create: exercises.map((entry) => ({
            exerciseId: entry.exerciseId,
            sortOrder: entry.sortOrder,
            notes: entry.notes,
            sets: {
              create: entry.sets.map((s) => ({
                setNumber: s.setNumber,
                reps: s.reps ?? null,
                weight: s.weight ?? null,
                durationSec: s.durationSec ?? null,
                completed: s.completed,
              })),
            },
          })),
        };
      }
    }

    const updated = await prisma.workoutSession.update({
      where: { id: params.id },
      data,
      include: {
        exercises: {
          include: {
            exercise: { select: { name: true, category: true } },
            sets: true,
          },
        },
      },
    });

    // Recalculate streak and award achievements on completion
    let achievements: Awaited<ReturnType<typeof awardAchievements>> = [];
    if (status === "completed") {
      await recalculateStreak(resolved.effectiveUserId).catch((e) =>
        console.error("Streak recalculation failed:", e)
      );
      achievements = await awardAchievements(resolved.effectiveUserId).catch((e) => {
        console.error("Achievement awarding failed:", e);
        return [];
      });
      logAudit(resolved.effectiveUserId, "workout.completed", { sessionId: params.id }).catch(() => {});
    }

    return NextResponse.json({ session: updated, achievements });
  } catch (error) {
    if (error instanceof Error && error.message === "Not authenticated") {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    console.error("Session update error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
