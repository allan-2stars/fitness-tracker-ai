import { resolveActiveUser } from "@/lib/active-profile";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET() {
  try {
    const resolved = await resolveActiveUser();

    const badges = await prisma.achievement.findMany({
      where: { userId: resolved.effectiveUserId },
      orderBy: { earnedAt: "desc" },
    });

    return NextResponse.json({ badges });
  } catch (error) {
    if (error instanceof Error && error.message === "Not authenticated") {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    console.error("Achievements list error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
