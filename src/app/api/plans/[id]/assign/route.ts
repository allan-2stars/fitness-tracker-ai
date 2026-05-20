import { requireAdmin } from "@/lib/active-profile";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { z } from "zod";
export const runtime = "nodejs";

const assignSchema = z.object({
  assignedUserId: z.string().nullable(), // null = assign to all, string = specific member
});

export async function PUT(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const resolved = await requireAdmin();

    const plan = await prisma.workoutPlan.findUnique({
      where: { id: params.id },
      select: { familyId: true },
    });

    if (!plan || plan.familyId !== resolved.familyId) {
      return NextResponse.json({ message: "Plan not found" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = assignSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ message: "Validation error" }, { status: 400 });
    }

    const { assignedUserId } = parsed.data;

    // Verify target user is in the same family
    if (assignedUserId) {
      const target = await prisma.user.findUnique({
        where: { id: assignedUserId },
        select: { familyId: true },
      });
      if (!target || target.familyId !== resolved.familyId) {
        return NextResponse.json({ message: "User not in family" }, { status: 403 });
      }
    }

    // Update all plan days with the new assignment
    await prisma.planDay.updateMany({
      where: { planId: params.id },
      data: { assignedUserId },
    });

    const updated = await prisma.workoutPlan.findUnique({
      where: { id: params.id },
      include: {
        days: {
          include: {
            exercises: { include: { exercise: { select: { name: true } } } },
          },
        },
      },
    });

    return NextResponse.json({ plan: updated });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "Not authenticated") return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
      if (error.message === "Admin access required") return NextResponse.json({ message: "Admin only" }, { status: 403 });
    }
    console.error("Plan assign error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
