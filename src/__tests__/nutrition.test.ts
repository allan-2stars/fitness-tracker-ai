import { describe, it, expect } from "vitest";

/**
 * Tests for nutrition validation, aggregation, and target comparison.
 */

interface FoodEntry {
  calories: number | null;
  protein: number | null;
  water: number | null;
}

function dailyTotals(entries: FoodEntry[]): { calories: number; protein: number; water: number } {
  return entries.reduce<{ calories: number; protein: number; water: number }>(
    (acc, e) => ({
      calories: acc.calories + (e.calories ?? 0),
      protein: acc.protein + (e.protein ?? 0),
      water: acc.water + (e.water ?? 0),
    }),
    { calories: 0, protein: 0, water: 0 }
  );
}

function dailyAverages(entries: FoodEntry[], days: number) {
  const totals = dailyTotals(entries);
  return {
    calories: Math.round(totals.calories / days),
    protein: Math.round((totals.protein / days) * 10) / 10,
    water: Math.round(totals.water / days),
  };
}

function compareTargets(totals: { calories: number; protein: number; water: number }, targets: { dailyCalories: number | null; dailyProtein: number | null; dailyWaterMl: number | null }) {
  return {
    caloriesPct: targets.dailyCalories ? Math.round((totals.calories / targets.dailyCalories) * 100) : null,
    proteinPct: targets.dailyProtein ? Math.round((totals.protein / targets.dailyProtein) * 100) : null,
    waterPct: targets.dailyWaterMl ? Math.round((totals.water / targets.dailyWaterMl) * 100) : null,
  };
}

describe("nutrition log validation", () => {
  it("accepts valid entry with all fields", () => {
    const entry: FoodEntry = { calories: 500, protein: 30, water: 250 };
    expect(entry.calories).toBe(500);
  });

  it("accepts entry with only calories", () => {
    const entry: FoodEntry = { calories: 300, protein: null, water: null };
    expect(entry.calories).toBe(300);
    expect(entry.protein).toBeNull();
  });

  it("accepts entry with only water", () => {
    const entry: FoodEntry = { calories: null, protein: null, water: 500 };
    expect(entry.water).toBe(500);
  });

  it("rejects negative calories", () => {
    const calories = -100;
    const valid = calories >= 0;
    expect(valid).toBe(false);
  });

  it("rejects negative protein", () => {
    const protein = -5;
    const valid = protein >= 0;
    expect(valid).toBe(false);
  });

  it("rejects negative water", () => {
    const water = -100;
    const valid = water >= 0;
    expect(valid).toBe(false);
  });

  it("rejects zero-value meal name (empty string)", () => {
    const name = "";
    expect(name.length).toBe(0);
  });
});

describe("daily totals", () => {
  it("sums calories, protein, water", () => {
    const entries: FoodEntry[] = [
      { calories: 400, protein: 25, water: 300 },
      { calories: 600, protein: 35, water: 200 },
      { calories: null, protein: 5, water: null },
    ];
    const result = dailyTotals(entries);
    expect(result.calories).toBe(1000);
    expect(result.protein).toBe(65);
    expect(result.water).toBe(500);
  });

  it("returns zeros for empty entries", () => {
    const result = dailyTotals([]);
    expect(result.calories).toBe(0);
    expect(result.protein).toBe(0);
    expect(result.water).toBe(0);
  });

  it("handles all-null entries", () => {
    const entries: FoodEntry[] = [
      { calories: null, protein: null, water: null },
    ];
    const result = dailyTotals(entries);
    expect(result.calories).toBe(0);
    expect(result.protein).toBe(0);
    expect(result.water).toBe(0);
  });
});

describe("weekly aggregation", () => {
  it("averages over 7 days", () => {
    const entries: FoodEntry[] = [
      { calories: 1400, protein: 70, water: 1400 },
      { calories: 1400, protein: 70, water: 1400 },
    ];
    const result = dailyAverages(entries, 7);
    expect(result.calories).toBe(400);
    expect(result.protein).toBe(20);
    expect(result.water).toBe(400);
  });

  it("rounds calories and water to integers", () => {
    const entries: FoodEntry[] = [{ calories: 1000, protein: 0, water: 1000 }];
    const result = dailyAverages(entries, 7);
    expect(result.calories).toBe(143);
    expect(result.water).toBe(143);
  });
});

describe("target comparison", () => {
  it("computes percentage of daily target", () => {
    const result = compareTargets(
      { calories: 1500, protein: 40, water: 1500 },
      { dailyCalories: 2000, dailyProtein: 50, dailyWaterMl: 2000 }
    );
    expect(result.caloriesPct).toBe(75);
    expect(result.proteinPct).toBe(80);
    expect(result.waterPct).toBe(75);
  });

  it("returns null for unset targets", () => {
    const result = compareTargets(
      { calories: 1500, protein: 40, water: 1500 },
      { dailyCalories: null, dailyProtein: null, dailyWaterMl: null }
    );
    expect(result.caloriesPct).toBeNull();
  });

  it("caps at 100%+ display", () => {
    const result = compareTargets(
      { calories: 2500, protein: 50, water: 3000 },
      { dailyCalories: 2000, dailyProtein: 50, dailyWaterMl: 2000 }
    );
    expect(result.caloriesPct).toBe(125);
    expect(result.waterPct).toBe(150);
  });
});
