import { resolveActiveUser, requireAdmin } from "@/lib/active-profile";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { z } from "zod";
export const runtime = "nodejs";

// --- POST: create plan ---

const createPlanSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(1000).nullable().optional(),
  difficultyLevel: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]),
  isTemplate: z.boolean().default(false),
  days: z.array(z.object({
    dayOfWeek: z.number().int().min(0).max(6),
    assignedUserId: z.string().nullable().optional(),
    exercises: z.array(z.object({
      exerciseId: z.string().min(1),
      sets: z.number().int().min(1).default(3),
      reps: z.number().int().min(1).default(12),
      durationSec: z.number().int().min(0).nullable().optional(),
      sortOrder: z.number().int().default(0),
    })),
  })),
});

export async function POST(req: Request) {
  try {
    const resolved = await requireAdmin();
    const body = await req.json();
    const parsed = createPlanSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { message: "Validation error", errors: parsed.error.issues },
        { status: 400 }
      );
    }

    const { name, description, difficultyLevel, isTemplate, days } = parsed.data;

    const plan = await prisma.workoutPlan.create({
      data: {
        familyId: resolved.familyId,
        name,
        description,
        difficultyLevel,
        isTemplate,
        days: {
          create: days.map((d) => ({
            dayOfWeek: d.dayOfWeek,
            assignedUserId: d.assignedUserId ?? null,
            exercises: {
              create: d.exercises.map((e) => ({
                exerciseId: e.exerciseId,
                sets: e.sets,
                reps: e.reps,
                durationSec: e.durationSec ?? null,
                sortOrder: e.sortOrder,
              })),
            },
          })),
        },
      },
      include: {
        days: {
          include: { exercises: { include: { exercise: { select: { name: true } } } } },
        },
      },
    });

    return NextResponse.json({ plan }, { status: 201 });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "Not authenticated") return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
      if (error.message === "Admin access required") return NextResponse.json({ message: "Admin only" }, { status: 403 });
    }
    console.error("Plan create error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}

// --- GET: list family plans ---

export async function GET() {
  try {
    const resolved = await resolveActiveUser();

    const plans = await prisma.workoutPlan.findMany({
      where: { familyId: resolved.familyId },
      include: {
        days: {
          include: {
            exercises: {
              include: { exercise: { select: { name: true, category: true } } },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ plans });
  } catch (error) {
    if (error instanceof Error && error.message === "Not authenticated") {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    console.error("Plans list error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
