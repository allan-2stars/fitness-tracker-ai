import { prisma } from "@/lib/prisma";
import { compare, hash } from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
export const runtime = "nodejs";

const verifySchema = z.object({
  email: z.string().email(),
  recoveryKey: z.string().min(12),
});

const resetSchema = z.object({
  email: z.string().email(),
  recoveryKey: z.string().min(12),
  newPassword: z.string().min(8).max(128),
});

// POST: verify recovery key
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ message: "Invalid input" }, { status: 400 });
    }

    const { email, recoveryKey } = parsed.data;

    const user = await prisma.user.findUnique({
      where: { email },
      select: { recoveryKeyHash: true },
    });

    if (!user?.recoveryKeyHash) {
      return NextResponse.json(
        { message: "No recovery key found for this account" },
        { status: 404 }
      );
    }

    const isValid = await compare(recoveryKey.toLowerCase().trim(), user.recoveryKeyHash);
    if (!isValid) {
      return NextResponse.json(
        { message: "Invalid recovery key" },
        { status: 403 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Recovery error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}

// PUT: reset password after recovery verified
export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const parsed = resetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ message: parsed.error.issues[0].message }, { status: 400 });
    }

    const { email, recoveryKey, newPassword } = parsed.data;

    const user = await prisma.user.findUnique({
      where: { email },
      select: { recoveryKeyHash: true },
    });

    if (!user?.recoveryKeyHash) {
      return NextResponse.json(
        { message: "No recovery key found for this account" },
        { status: 404 }
      );
    }

    const isValid = await compare(recoveryKey.toLowerCase().trim(), user.recoveryKeyHash);
    if (!isValid) {
      return NextResponse.json(
        { message: "Invalid recovery key" },
        { status: 403 }
      );
    }

    const passwordHash = await hash(newPassword, 12);

    await prisma.user.update({
      where: { email },
      data: { passwordHash },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Recovery reset error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
