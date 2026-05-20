import { resolveActiveUser } from "@/lib/active-profile";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { z } from "zod";

export const runtime = "nodejs";

const updateSchema = z.object({
  workoutReminderEnabled: z.boolean().optional(),
  workoutReminderTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  nutritionReminderEnabled: z.boolean().optional(),
  nutritionReminderTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
});

export async function GET() {
  try {
    const resolved = await resolveActiveUser();

    const prefs = await prisma.notificationPrefs.upsert({
      where: { userId: resolved.effectiveUserId },
      create: { userId: resolved.effectiveUserId },
      update: {},
      select: {
        workoutReminderEnabled: true,
        workoutReminderTime: true,
        nutritionReminderEnabled: true,
        nutritionReminderTime: true,
      },
    });

    return NextResponse.json(prefs);
  } catch (error) {
    if (error instanceof Error && error.message === "Not authenticated") {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const resolved = await resolveActiveUser();
    const body = await req.json();
    const parsed = updateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { message: "Validation error", errors: parsed.error.issues },
        { status: 400 }
      );
    }

    await prisma.notificationPrefs.upsert({
      where: { userId: resolved.effectiveUserId },
      create: { userId: resolved.effectiveUserId, ...parsed.data },
      update: parsed.data,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof Error && error.message === "Not authenticated") {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
