import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getActiveProfileCookieName } from "@/lib/active-profile";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
export const runtime = "nodejs";

const switchSchema = z.object({
  userId: z.string().min(1),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = switchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { userId } = parsed.data;

  const currentUser = await prisma.user.findUnique({
    where: { email: session.user.email! },
    select: { id: true, familyId: true },
  });

  const targetUser = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, familyId: true, name: true },
  });

  if (!targetUser || targetUser.familyId !== currentUser?.familyId) {
    return NextResponse.json({ error: "Not in same family" }, { status: 403 });
  }

  // Set active profile cookie — persists for 30 days on shared device
  const cookieStore = cookies();
  cookieStore.set(getActiveProfileCookieName(), targetUser.id, {
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });

  return NextResponse.json({
    success: true,
    user: { id: targetUser.id, name: targetUser.name },
  });
}
