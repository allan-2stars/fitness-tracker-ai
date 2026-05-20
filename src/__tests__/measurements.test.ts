import { describe, it, expect } from "vitest";

/**
 * Tests for measurement trend aggregation logic.
 * Tests the bucket grouping without hitting the database.
 */

interface RawMeasurement {
  date: string; // YYYY-MM-DD
  weight: number;
}

interface TrendPoint {
  date: string;
  avg: number;
  min: number;
  max: number;
  count: number;
}

function formatBucketDate(dateStr: string, bucket: "day" | "week" | "month"): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  switch (bucket) {
    case "day":
      return dateStr;
    case "week": {
      const date = new Date(y, m - 1, d);
      const dayOfWeek = date.getDay();
      const monday = new Date(date);
      monday.setDate(date.getDate() - ((dayOfWeek + 6) % 7));
      return `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, "0")}-${String(monday.getDate()).padStart(2, "0")}`;
    }
    case "month":
      return `${y}-${String(m).padStart(2, "0")}`;
  }
}

function aggregateTrends(
  measurements: RawMeasurement[],
  bucket: "day" | "week" | "month"
): TrendPoint[] {
  if (measurements.length === 0) return [];

  const groups = new Map<string, number[]>();

  for (const m of measurements) {
    const key = formatBucketDate(m.date, bucket);
    const values = groups.get(key) ?? [];
    values.push(m.weight);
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
  return points;
}

describe("measurement trend aggregation", () => {
  it("returns empty for no measurements", () => {
    const result = aggregateTrends([], "day");
    expect(result).toEqual([]);
  });

  it("returns single point for single measurement", () => {
    const result = aggregateTrends([{ date: "2026-05-20", weight: 82.4 }], "day");
    expect(result.length).toBe(1);
    expect(result[0].avg).toBe(82.4);
    expect(result[0].min).toBe(82.4);
    expect(result[0].max).toBe(82.4);
    expect(result[0].count).toBe(1);
  });

  it("aggregates daily — same day multiple entries", () => {
    const result = aggregateTrends([
      { date: "2026-05-20", weight: 82 },
      { date: "2026-05-20", weight: 84 },
    ], "day");
    expect(result.length).toBe(1);
    expect(result[0].avg).toBe(83);
    expect(result[0].min).toBe(82);
    expect(result[0].max).toBe(84);
    expect(result[0].count).toBe(2);
  });

  it("aggregates weekly — different days in same week", () => {
    const result = aggregateTrends([
      { date: "2026-05-11", weight: 80 }, // Monday
      { date: "2026-05-13", weight: 82 }, // Wednesday (same week)
      { date: "2026-05-19", weight: 84 }, // Tuesday (next week)
    ], "week");
    expect(result.length).toBe(2); // Week of May 11 and week of May 18
  });

  it("aggregates monthly", () => {
    const result = aggregateTrends([
      { date: "2026-05-01", weight: 80 },
      { date: "2026-05-15", weight: 82 },
      { date: "2026-06-01", weight: 81 },
    ], "month");
    expect(result.length).toBe(2); // May, June
    const mayPoint = result.find((p) => p.date === "2026-05");
    expect(mayPoint).toBeDefined();
    expect(mayPoint!.avg).toBe(81);
    expect(mayPoint!.count).toBe(2);
  });

  it("range filter — excludes measurements before from date", () => {
    const from = new Date("2026-05-15");
    from.setHours(0, 0, 0, 0);

    const all = [
      { date: "2026-05-10", weight: 80 },
      { date: "2026-05-16", weight: 82 },
      { date: "2026-05-20", weight: 84 },
    ];

    // Simulate range filtering (done in getTrends)
    const filtered = all.filter((m) => new Date(m.date) >= from);
    const result = aggregateTrends(filtered, "day");
    expect(result.length).toBe(2); // May 16 and May 20
  });

  it("sorts by date ascending", () => {
    const result = aggregateTrends([
      { date: "2026-05-20", weight: 84 },
      { date: "2026-05-10", weight: 80 },
    ], "day");
    expect(result[0].date).toBe("2026-05-10");
    expect(result[1].date).toBe("2026-05-20");
  });
});
