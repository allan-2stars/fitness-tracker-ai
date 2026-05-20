"use client";

import { useState, useEffect } from "react";

interface FoodLog {
  id: string;
  date: string;
  mealType: string;
  name: string;
  calories: number | null;
  protein: number | null;
  water: number | null;
}

interface NutritionSummary {
  range: string;
  totalCalories: number;
  totalProtein: number;
  totalWater: number;
  dailyAverages: { calories: number; protein: number; water: number };
  targets: { dailyCalories: number | null; dailyProtein: number | null; dailyWaterMl: number | null };
}

export function NutritionClient() {
  const [logs, setLogs] = useState<FoodLog[]>([]);
  const [summary, setSummary] = useState<NutritionSummary | null>(null);
  const [targets, setTargets] = useState({ dailyCaloriesTarget: null as number | null, dailyProteinTarget: null as number | null, dailyWaterMlTarget: null as number | null });
  const [form, setForm] = useState({ name: "", calories: "", protein: "", water: "", mealType: "SNACK" });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [showTargets, setShowTargets] = useState(false);

  const fetchData = async () => {
    const [logsRes, sumRes, tgtRes] = await Promise.all([
      fetch("/api/nutrition/logs?limit=20"),
      fetch("/api/nutrition/summary?range=day"),
      fetch("/api/nutrition/targets"),
    ]);
    if (logsRes.ok) { const d = await logsRes.json(); setLogs(d.logs ?? []); }
    if (sumRes.ok) { setSummary(await sumRes.json()); }
    if (tgtRes.ok) { setTargets(await tgtRes.json()); }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  async function handleLog(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    const res = await fetch("/api/nutrition/logs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name,
        mealType: form.mealType,
        calories: form.calories ? parseInt(form.calories) : undefined,
        protein: form.protein ? parseFloat(form.protein) : undefined,
        water: form.water ? parseInt(form.water) : undefined,
      }),
    });

    if (res.ok) {
      setForm({ name: "", calories: "", protein: "", water: "", mealType: "SNACK" });
      setMessage("Logged!");
      await fetchData();
    } else {
      const d = await res.json();
      setMessage(d.message ?? "Failed");
    }
    setSaving(false);
  }

  async function handleTargets(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await fetch("/api/nutrition/targets", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        dailyCaloriesTarget: targets.dailyCaloriesTarget,
        dailyProteinTarget: targets.dailyProteinTarget,
        dailyWaterMlTarget: targets.dailyWaterMlTarget,
      }),
    });
    if (res.ok) {
      setShowTargets(false);
      await fetchData();
    }
    setSaving(false);
  }

  if (loading) {
    return (
      <div className="max-w-lg mx-auto p-4 space-y-4 animate-pulse">
        <div className="h-16 bg-surface-strong rounded-xl" />
        <div className="h-24 bg-surface-strong rounded-xl" />
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto p-4 space-y-6">
      <h2 className="text-display-lg">Nutrition</h2>

      {/* Quick log form */}
      <form onSubmit={handleLog} className="bg-canvas rounded-xl border border-hairline shadow-card p-4 space-y-3">
        <h3 className="text-title-sm">Log Food / Water</h3>
        <div className="flex gap-2">
          <select
            value={form.mealType}
            onChange={(e) => setForm({ ...form, mealType: e.target.value })}
            className="border border-hairline rounded-lg px-3 py-2 text-body-sm bg-canvas"
          >
            <option value="BREAKFAST">Breakfast</option>
            <option value="LUNCH">Lunch</option>
            <option value="DINNER">Dinner</option>
            <option value="SNACK">Snack</option>
          </select>
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="flex-1 border border-hairline rounded-lg px-3 py-2 text-body-md focus:outline-none focus:ring-2 focus:ring-brand-500"
            placeholder="e.g., Chicken salad"
          />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="block text-caption text-muted mb-0.5">Calories</label>
            <input type="number" min="0" value={form.calories} onChange={(e) => setForm({ ...form, calories: e.target.value })}
              className="w-full border border-hairline rounded-lg px-2 py-1.5 text-body-sm focus:outline-none focus:ring-2 focus:ring-brand-500" placeholder="0" />
          </div>
          <div>
            <label className="block text-caption text-muted mb-0.5">Protein (g)</label>
            <input type="number" min="0" step="0.1" value={form.protein} onChange={(e) => setForm({ ...form, protein: e.target.value })}
              className="w-full border border-hairline rounded-lg px-2 py-1.5 text-body-sm focus:outline-none focus:ring-2 focus:ring-brand-500" placeholder="0" />
          </div>
          <div>
            <label className="block text-caption text-muted mb-0.5">Water (ml)</label>
            <input type="number" min="0" value={form.water} onChange={(e) => setForm({ ...form, water: e.target.value })}
              className="w-full border border-hairline rounded-lg px-2 py-1.5 text-body-sm focus:outline-none focus:ring-2 focus:ring-brand-500" placeholder="0" />
          </div>
        </div>
        {message && <p className={`text-body-sm ${message === "Logged!" ? "text-brand-600" : "text-red-600"}`}>{message}</p>}
        <button type="submit" disabled={saving}
          className="w-full bg-brand-500 text-white rounded-full py-3 text-title-sm font-medium hover:bg-brand-600 disabled:opacity-50 transition-colors tap-target">
          {saving ? "Saving..." : "Log Entry"}
        </button>
      </form>

      {/* Daily summary */}
      {summary && (
        <div className="bg-canvas rounded-xl border border-hairline shadow-card p-4 space-y-3">
          <h3 className="text-title-sm">Today&apos;s Summary</h3>
          <div className="grid grid-cols-3 gap-3">
            <SummaryStat label="Calories" value={summary.totalCalories} target={summary.targets.dailyCalories} unit="kcal" />
            <SummaryStat label="Protein" value={summary.totalProtein} target={summary.targets.dailyProtein} unit="g" decimals />
            <SummaryStat label="Water" value={summary.totalWater} target={summary.targets.dailyWaterMl} unit="ml" />
          </div>
          {(!summary.targets.dailyCalories && !summary.targets.dailyProtein && !summary.targets.dailyWaterMl) && (
            <button onClick={() => setShowTargets(!showTargets)}
              className="text-body-sm text-brand-600 hover:underline">
              Set daily targets
            </button>
          )}
        </div>
      )}

      {/* Targets form */}
      {showTargets && (
        <form onSubmit={handleTargets} className="bg-canvas rounded-xl border border-hairline shadow-card p-4 space-y-3">
          <h3 className="text-title-sm">Daily Targets</h3>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-caption text-muted mb-0.5">Calories</label>
              <input type="number" min="0" value={targets.dailyCaloriesTarget ?? ""}
                onChange={(e) => setTargets({ ...targets, dailyCaloriesTarget: e.target.value ? parseInt(e.target.value) : null })}
                className="w-full border border-hairline rounded-lg px-2 py-1.5 text-body-sm focus:outline-none focus:ring-2 focus:ring-brand-500" placeholder="2000" />
            </div>
            <div>
              <label className="block text-caption text-muted mb-0.5">Protein (g)</label>
              <input type="number" min="0" value={targets.dailyProteinTarget ?? ""}
                onChange={(e) => setTargets({ ...targets, dailyProteinTarget: e.target.value ? parseInt(e.target.value) : null })}
                className="w-full border border-hairline rounded-lg px-2 py-1.5 text-body-sm focus:outline-none focus:ring-2 focus:ring-brand-500" placeholder="50" />
            </div>
            <div>
              <label className="block text-caption text-muted mb-0.5">Water (ml)</label>
              <input type="number" min="0" value={targets.dailyWaterMlTarget ?? ""}
                onChange={(e) => setTargets({ ...targets, dailyWaterMlTarget: e.target.value ? parseInt(e.target.value) : null })}
                className="w-full border border-hairline rounded-lg px-2 py-1.5 text-body-sm focus:outline-none focus:ring-2 focus:ring-brand-500" placeholder="2000" />
            </div>
          </div>
          <button type="submit" disabled={saving}
            className="w-full bg-brand-500 text-white rounded-full py-2.5 text-body-sm font-medium hover:bg-brand-600 disabled:opacity-50 transition-colors">
            Save Targets
          </button>
        </form>
      )}

      {/* Recent logs */}
      {logs.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-title-sm">Recent Entries</h3>
          {logs.slice(0, 10).map((l) => (
            <div key={l.id} className="bg-canvas rounded-lg border border-hairline px-4 py-3 flex items-center justify-between">
              <div>
                <p className="text-body-sm font-medium">{l.name}</p>
                <p className="text-caption text-muted">
                  {l.mealType.charAt(0) + l.mealType.slice(1).toLowerCase()} · {new Date(l.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                </p>
              </div>
              <div className="flex gap-3 text-caption text-muted">
                {l.calories ? <span>{l.calories} kcal</span> : null}
                {l.protein ? <span>{l.protein}g protein</span> : null}
                {l.water ? <span>{l.water}ml water</span> : null}
              </div>
            </div>
          ))}
        </div>
      )}

      {logs.length === 0 && (
        <div className="bg-surface rounded-xl p-8 text-center border border-hairline">
          <p className="text-muted">No food or water logged today.</p>
        </div>
      )}
    </div>
  );
}

function SummaryStat({ label, value, target, unit, decimals }: {
  label: string; value: number; target: number | null; unit: string; decimals?: boolean;
}) {
  const pct = target && target > 0 ? Math.round((value / target) * 100) : null;
  const display = decimals ? Math.round(value * 10) / 10 : Math.round(value);

  return (
    <div className="text-center">
      <p className="text-display-md text-brand-600">{display}</p>
      <p className="text-caption text-muted">{unit}</p>
      {target && (
        <div className="mt-1 h-1.5 bg-surface-strong rounded-full overflow-hidden">
          <div className={`h-full rounded-full transition-all ${pct && pct >= 100 ? "bg-brand-500" : "bg-brand-300"}`}
            style={{ width: `${Math.min(pct ?? 0, 100)}%` }} />
        </div>
      )}
      <p className="text-caption text-muted mt-0.5">{label}</p>
    </div>
  );
}
