import { resolveActiveUser } from "@/lib/active-profile";
import { prisma } from "@/lib/prisma";
import { recalculateStreak } from "@/lib/streaks";
import { awardAchievements } from "@/lib/achievements";
import { NextResponse } from "next/server";
import { z } from "zod";
export const runtime = "nodejs";

// --- POST — create an ACTIVE workout session ---

const createActiveSchema = z.object({
  planDayId: z.string().nullable().optional(),
  notes: z.string().max(1000).nullable().optional(),
});

export async function POST(req: Request) {
  try {
    const resolved = await resolveActiveUser();
    const body = await req.json();
    const parsed = createActiveSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { message: "Validation error", errors: parsed.error.issues },
        { status: 400 }
      );
    }

    // Prevent duplicate active sessions
    const existing = await prisma.workoutSession.findFirst({
      where: { userId: resolved.effectiveUserId, status: "active" },
      select: { id: true, startedAt: true, planDayId: true },
    });

    if (existing) {
      return NextResponse.json({
        session: existing,
        resumed: true,
      });
    }

    const session = await prisma.workoutSession.create({
      data: {
        userId: resolved.effectiveUserId,
        status: "active",
        planDayId: parsed.data.planDayId ?? null,
        notes: parsed.data.notes,
      },
    });

    return NextResponse.json({ session, resumed: false }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "Not authenticated") {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    console.error("Session create error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}

// --- GET — list sessions for the active profile (paginated) ---

const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  status: z.enum(["active", "completed", "abandoned"]).default("completed"),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export async function GET(req: Request) {
  try {
    const resolved = await resolveActiveUser();
    const { searchParams } = new URL(req.url);

    const parsed = listQuerySchema.safeParse({
      page: searchParams.get("page") ?? "1",
      limit: searchParams.get("limit") ?? "20",
      status: searchParams.get("status") ?? "completed",
      from: searchParams.get("from"),
      to: searchParams.get("to"),
    });

    if (!parsed.success) {
      return NextResponse.json({ message: "Invalid params" }, { status: 400 });
    }

    const { page, limit, status, from, to } = parsed.data;
    const skip = (page - 1) * limit;

    const where: any = {
      userId: resolved.effectiveUserId,
      status,
    };

    if (from || to) {
      where.completedAt = {};
      if (from) where.completedAt.gte = new Date(from + "T00:00:00.000Z");
      if (to) where.completedAt.lte = new Date(to + "T23:59:59.999Z");
    }

    const [sessions, total] = await Promise.all([
      prisma.workoutSession.findMany({
        where,
        orderBy: { completedAt: "desc" },
        skip,
        take: limit,
        include: {
          exercises: {
            select: {
              id: true,
              exercise: { select: { name: true } },
              sets: { select: { completed: true } },
            },
          },
        },
      }),
      prisma.workoutSession.count({ where }),
    ]);

    const summaries = sessions.map((s) => ({
      id: s.id,
      startedAt: s.startedAt,
      completedAt: s.completedAt,
      status: s.status,
      exerciseCount: s.exercises.length,
      setCount: s.exercises.reduce((sum, e) => sum + e.sets.length, 0),
      exercises: s.exercises.map((e) => ({
        name: e.exercise.name,
        completedSets: e.sets.filter((set) => set.completed).length,
        totalSets: e.sets.length,
      })),
    }));

    // Also return any active session for resume flow
    const activeSession = await prisma.workoutSession.findFirst({
      where: { userId: resolved.effectiveUserId, status: "active" },
      select: { id: true, startedAt: true, planDayId: true },
    });

    return NextResponse.json({
      sessions: summaries,
      activeSession,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    if (error instanceof Error && error.message === "Not authenticated") {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    console.error("Sessions list error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
