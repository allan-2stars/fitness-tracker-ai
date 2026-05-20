import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const prisma = globalForPrisma.prisma || new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL,
    },
  },
});

// Enable WAL mode for concurrent family writes
async function enableWAL() {
  try {
    await prisma.$executeRawUnsafe("PRAGMA journal_mode=WAL");
    await prisma.$executeRawUnsafe("PRAGMA busy_timeout=5000");
    await prisma.$executeRawUnsafe("PRAGMA synchronous=NORMAL");
  } catch {
    // WAL pragma may run multiple times in dev (hot reload) — ignore
  }
}

// Run on first connect
if (!globalForPrisma.prisma) {
  enableWAL().catch(() => {});
}

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
