import { prisma } from "@/lib/prisma";

export type TrendRange = "30d" | "90d" | "1y";
export type Bucket = "day" | "week" | "month";

interface TrendPoint {
  date: string;
  avg: number;
  min: number;
  max: number;
  count: number;
}

interface TrendResult {
  metric: string;
  range: TrendRange;
  bucket: Bucket;
  points: TrendPoint[];
}

function getRangeDays(range: TrendRange): number {
  switch (range) {
    case "30d": return 30;
    case "90d": return 90;
    case "1y": return 365;
    default: return 90;
  }
}

function getBucketForRange(range: TrendRange): Bucket {
  switch (range) {
    case "30d": return "day";
    case "90d": return "week";
    case "1y": return "month";
    default: return "week";
  }
}

function formatBucketDate(date: Date, bucket: Bucket): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");

  switch (bucket) {
    case "day":
      return `${y}-${m}-${d}`;
    case "week": {
      // Bucket by Monday of the week
      const dayOfWeek = date.getDay();
      const monday = new Date(date);
      monday.setDate(date.getDate() - ((dayOfWeek + 6) % 7));
      const my = monday.getFullYear();
      const mm = String(monday.getMonth() + 1).padStart(2, "0");
      const md = String(monday.getDate()).padStart(2, "0");
      return `${my}-${mm}-${md}`;
    }
    case "month":
      return `${y}-${m}`;
    default:
      return `${y}-${m}-${d}`;
  }
}

export async function getTrends(
  userId: string,
  range: TrendRange = "90d",
  bucket?: Bucket
): Promise<TrendResult> {
  const actualBucket = bucket ?? getBucketForRange(range);
  const daysAgo = getRangeDays(range);
  const from = new Date();
  from.setDate(from.getDate() - daysAgo);
  from.setHours(0, 0, 0, 0);

  const measurements = await prisma.measurementLog.findMany({
    where: {
      userId,
      date: { gte: from },
      weight: { not: null },
    },
    orderBy: { date: "asc" },
    select: { date: true, weight: true },
  });

  if (measurements.length === 0) {
    return { metric: "bodyWeightKg", range, bucket: actualBucket, points: [] };
  }

  // Group by bucket
  const groups = new Map<string, number[]>();

  for (const m of measurements) {
    const key = formatBucketDate(new Date(m.date), actualBucket);
    const values = groups.get(key) ?? [];
    values.push(m.weight!);
    groups.set(key, values);
  }

  const points: TrendPoint[] = [];

  for (const [date, values] of Array.from(groups.entries())) {
    const sum = values.reduce((a: number, b: number) => a + b, 0);
    points.push({
      date,
      avg: Math.round((sum / values.length) * 10) / 10,
      min: Math.min(...values),
      max: Math.max(...values),
      count: values.length,
    });
  }

  points.sort((a, b) => a.date.localeCompare(b.date));

  return { metric: "bodyWeightKg", range, bucket: actualBucket, points };
}
