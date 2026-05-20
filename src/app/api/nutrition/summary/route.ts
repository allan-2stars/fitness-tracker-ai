import { resolveActiveUser } from "@/lib/active-profile";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { z } from "zod";

export const runtime = "nodejs";

const querySchema = z.object({
  range: z.enum(["day", "week"]).default("day"),
});

export async function GET(req: Request) {
  try {
    const resolved = await resolveActiveUser();
    const { searchParams } = new URL(req.url);

    const parsed = querySchema.safeParse({
      range: searchParams.get("range") ?? "day",
    });

    if (!parsed.success) {
      return NextResponse.json({ message: "Invalid params" }, { status: 400 });
    }

    const { range } = parsed.data;
    const now = new Date();

    let from: Date;
    if (range === "day") {
      from = new Date(now);
      from.setHours(0, 0, 0, 0);
    } else {
      from = new Date(now);
      from.setDate(from.getDate() - 6);
      from.setHours(0, 0, 0, 0);
    }

    const logs = await prisma.foodLog.findMany({
      where: {
        userId: resolved.effectiveUserId,
        date: { gte: from, lte: now },
      },
      select: { date: true, calories: true, protein: true, water: true },
    });

    let totalCalories = 0;
    let totalProtein = 0;
    let totalWater = 0;

    for (const l of logs) {
      totalCalories += l.calories ?? 0;
      totalProtein += (l.protein ?? 0);
      totalWater += l.water ?? 0;
    }

    const daysInRange = range === "day" ? 1 : 7;

    // Fetch user targets
    const user = await prisma.user.findUnique({
      where: { id: resolved.effectiveUserId },
      select: { dailyCaloriesTarget: true, dailyProteinTarget: true, dailyWaterMlTarget: true },
    });

    const summary = {
      range,
      from: from.toISOString(),
      to: now.toISOString(),
      totalCalories,
      totalProtein: Math.round(totalProtein * 10) / 10,
      totalWater,
      dailyAverages: {
        calories: Math.round(totalCalories / daysInRange),
        protein: Math.round((totalProtein / daysInRange) * 10) / 10,
        water: Math.round(totalWater / daysInRange),
      },
      targets: {
        dailyCalories: user?.dailyCaloriesTarget ?? null,
        dailyProtein: user?.dailyProteinTarget ?? null,
        dailyWaterMl: user?.dailyWaterMlTarget ?? null,
      },
    };

    return NextResponse.json(summary);
  } catch (error) {
    if (error instanceof Error && error.message === "Not authenticated") {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    console.error("Nutrition summary error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
