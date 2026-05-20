import { resolveActiveUser } from "@/lib/active-profile";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { z } from "zod";

export const runtime = "nodejs";

const createSchema = z.object({
  weight: z.number().min(10).max(300),
  waist: z.number().min(20).max(200).nullable().optional(),
  notes: z.string().max(500).nullable().optional(),
});

// POST — create measurement log
export async function POST(req: Request) {
  try {
    const resolved = await resolveActiveUser();
    const body = await req.json();
    const parsed = createSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { message: "Validation error", errors: parsed.error.issues },
        { status: 400 }
      );
    }

    const { weight, waist, notes } = parsed.data;

    const log = await prisma.measurementLog.create({
      data: {
        userId: resolved.effectiveUserId,
        weight,
        waist: waist ?? null,
        notes,
      },
    });

    return NextResponse.json({ log }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "Not authenticated") {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    console.error("Measurement create error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}

// GET — list measurement logs
export async function GET(req: Request) {
  try {
    const resolved = await resolveActiveUser();
    const { searchParams } = new URL(req.url);
    const limit = Math.min(parseInt(searchParams.get("limit") ?? "20"), 50);
    const page = Math.max(parseInt(searchParams.get("page") ?? "1"), 1);
    const skip = (page - 1) * limit;

    const [logs, total] = await Promise.all([
      prisma.measurementLog.findMany({
        where: { userId: resolved.effectiveUserId },
        orderBy: { date: "desc" },
        skip,
        take: limit,
      }),
      prisma.measurementLog.count({
        where: { userId: resolved.effectiveUserId },
      }),
    ]);

    return NextResponse.json({
      logs,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    if (error instanceof Error && error.message === "Not authenticated") {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    console.error("Measurements list error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
