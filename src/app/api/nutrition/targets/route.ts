import { resolveActiveUser } from "@/lib/active-profile";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { z } from "zod";

export const runtime = "nodejs";

const updateSchema = z.object({
  dailyCaloriesTarget: z.number().int().min(0).max(20000).nullable().optional(),
  dailyProteinTarget: z.number().int().min(0).max(1000).nullable().optional(),
  dailyWaterMlTarget: z.number().int().min(0).max(20000).nullable().optional(),
});

export async function GET() {
  try {
    const resolved = await resolveActiveUser();

    const user = await prisma.user.findUnique({
      where: { id: resolved.effectiveUserId },
      select: {
        dailyCaloriesTarget: true,
        dailyProteinTarget: true,
        dailyWaterMlTarget: true,
      },
    });

    return NextResponse.json({
      dailyCaloriesTarget: user?.dailyCaloriesTarget ?? null,
      dailyProteinTarget: user?.dailyProteinTarget ?? null,
      dailyWaterMlTarget: user?.dailyWaterMlTarget ?? null,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "Not authenticated") {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    console.error("Targets fetch error:", error);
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

    await prisma.user.update({
      where: { id: resolved.effectiveUserId },
      data: parsed.data,
    });

    const updated = await prisma.user.findUnique({
      where: { id: resolved.effectiveUserId },
      select: {
        dailyCaloriesTarget: true,
        dailyProteinTarget: true,
        dailyWaterMlTarget: true,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    if (error instanceof Error && error.message === "Not authenticated") {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    console.error("Targets update error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
