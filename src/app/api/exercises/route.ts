import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { z } from "zod";
export const runtime = "nodejs";

const querySchema = z.object({
  category: z.enum(["BODYWEIGHT", "CARDIO", "STRENGTH", "FLEXIBILITY", "CORE"]).optional(),
  difficulty: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).optional(),
  custom: z.enum(["true", "false"]).optional(),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const parsed = querySchema.safeParse(Object.fromEntries(searchParams));

  if (!parsed.success) {
    return NextResponse.json({ message: "Invalid filter" }, { status: 400 });
  }

  const { category, difficulty, custom } = parsed.data;

  const exercises = await prisma.exercise.findMany({
    where: {
      ...(category && { category }),
      ...(difficulty && { difficulty }),
      ...(custom !== undefined && { isCustom: custom === "true" }),
    },
    orderBy: { name: "asc" },
  });

  return NextResponse.json({ exercises });
}
