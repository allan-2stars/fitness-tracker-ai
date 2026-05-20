import { resolveActiveUser } from "@/lib/active-profile";
import { getTrends } from "@/lib/measurements";
import type { TrendRange, Bucket } from "@/lib/measurements";
import { NextResponse } from "next/server";
import { z } from "zod";

export const runtime = "nodejs";

const querySchema = z.object({
  range: z.enum(["30d", "90d", "1y"]).default("90d"),
  bucket: z.enum(["day", "week", "month"]).optional(),
});

export async function GET(req: Request) {
  try {
    const resolved = await resolveActiveUser();
    const { searchParams } = new URL(req.url);

    const parsed = querySchema.safeParse({
      range: searchParams.get("range") ?? "90d",
      bucket: searchParams.get("bucket") ?? undefined,
    });

    if (!parsed.success) {
      return NextResponse.json({ message: "Invalid params" }, { status: 400 });
    }

    const { range, bucket } = parsed.data;
    const result = await getTrends(resolved.effectiveUserId, range as TrendRange, bucket as Bucket | undefined);

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof Error && error.message === "Not authenticated") {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    console.error("Trends error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
