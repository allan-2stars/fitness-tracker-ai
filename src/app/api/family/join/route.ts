import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { z } from "zod";
export const runtime = "nodejs";

const joinSchema = z.object({
  code: z.string().min(1, "Invite code is required").max(64).regex(/^[a-f0-9]+$/, "Invalid invite code format"),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = joinSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: parsed.error.issues[0].message }, { status: 400 });
  }

  const { code } = parsed.data;

  const family = await prisma.family.findUnique({
    where: { inviteCode: code },
  });

  if (!family) {
    return NextResponse.json(
      { message: "Invalid invite code. Check with your family admin." },
      { status: 404 }
    );
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email! },
    select: { familyId: true },
  });

  if (user?.familyId) {
    return NextResponse.json(
      { message: "You are already in a family group" },
      { status: 409 }
    );
  }

  await prisma.user.update({
    where: { email: session.user.email! },
    data: { familyId: family.id, role: "MEMBER" },
  });

  return NextResponse.json({ success: true, familyName: family.name });
}
