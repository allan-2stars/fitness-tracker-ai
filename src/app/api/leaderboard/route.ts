import { resolveActiveUser } from "@/lib/active-profile";
import { getLeaderboard } from "@/lib/leaderboard";
import type { LeaderboardPeriod } from "@/lib/leaderboard";
import { NextResponse } from "next/server";
import { z } from "zod";

export const runtime = "nodejs";

const querySchema = z.object({
  period: z.enum(["week", "month"]).default("week"),
});

export async function GET(req: Request) {
  try {
    const resolved = await resolveActiveUser();
    const { searchParams } = new URL(req.url);

    const parsed = querySchema.safeParse({
      period: searchParams.get("period") ?? "week",
    });

    if (!parsed.success) {
      return NextResponse.json({ message: "Invalid params" }, { status: 400 });
    }

    const result = await getLeaderboard(
      resolved.familyId,
      parsed.data.period as LeaderboardPeriod,
      resolved.effectiveUserId
    );

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof Error && error.message === "Not authenticated") {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    console.error("Leaderboard error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
