import { resolveActiveUser } from "@/lib/active-profile";
import { prisma } from "@/lib/prisma";
import { recalculateStreak } from "@/lib/streaks";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET() {
  try {
    const resolved = await resolveActiveUser();

    // Always recalculate for authoritative streak data
    const result = await recalculateStreak(resolved.effectiveUserId);

    return NextResponse.json({
      currentStreak: result.currentStreak,
      longestStreak: result.longestStreak,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "Not authenticated") {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    console.error("Streak error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
