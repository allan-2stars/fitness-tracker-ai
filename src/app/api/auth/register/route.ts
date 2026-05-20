import { prisma } from "@/lib/prisma";
import { hash } from "bcryptjs";
import { randomInt } from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";

export const runtime = "nodejs";

const WORDLIST = [
  "apple", "bridge", "climb", "dawn", "eagle", "flame", "grape", "haven",
  "ivory", "jazz", "kite", "lake", "maple", "night", "ocean", "piano",
  "quest", "river", "storm", "tiger", "unity", "vista", "wave", "xenon",
  "youth", "zebra", "anchor", "bloom", "crane", "delta", "ember", "frost",
  "globe", "horizon", "iris", "jungle", "kiwi", "lunar", "mango", "noble",
  "orbit", "pearl", "quartz", "raven", "spirit", "tulip", "ultra", "vivid",
  "whale", "yoga", "zest", "aurora", "breeze", "coral", "dragon", "echo",
  "falcon", "garden", "harbor", "iron", "jade", "kelp", "lemon", "meadow",
  "nova", "olive", "prism", "quiet", "rose", "sage", "titan", "umber",
  "vapor", "woven", "azure", "birch", "cedar", "dune", "elder", "flint",
];

function generateRecoveryKey(): string {
  const words: string[] = [];
  const used = new Set<number>();
  while (words.length < 12) {
    const idx = randomInt(0, WORDLIST.length);
    if (!used.has(idx)) {
      used.add(idx);
      words.push(WORDLIST[idx]);
    }
  }
  return words.join(" ");
}

const registerSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { message: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const { name, email, password } = parsed.data;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { message: "An account with this email already exists" },
        { status: 409 }
      );
    }

    const recoveryKey = generateRecoveryKey();
    const passwordHash = await hash(password, 12);
    const recoveryKeyHash = await hash(recoveryKey, 12);

    await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        recoveryKeyHash,
      },
    });

    return NextResponse.json({
      success: true,
      recoveryKey, // Return plaintext key — show once, never stored
    }, { status: 201 });
  } catch (error) {
    console.error("Registration error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}
