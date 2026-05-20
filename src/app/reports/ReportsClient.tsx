"use client";

import { useState, useEffect } from "react";

export function ReportsClient() {
  const [report, setReport] = useState<any>(null);
  const [cached, setCached] = useState(false);
  const [generatedAt, setGeneratedAt] = useState("");
  const [generating, setGenerating] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchReport = async () => {
    setLoading(true);
    const res = await fetch("/api/reports/weekly");
    if (res.ok) {
      const d = await res.json();
      setReport(d.report);
      setCached(d.cached ?? false);
      setGeneratedAt(d.generatedAt ?? "");
      setMessage(d.message ?? "");
    }
    setLoading(false);
  };

  useEffect(() => { fetchReport(); }, []);

  async function handleGenerate() {
    setGenerating(true);
    const res = await fetch("/api/reports/weekly", { method: "POST" });
    if (res.ok) {
      const d = await res.json();
      setReport(d.report);
      setCached(false);
      setGeneratedAt("");
    } else {
      const d = await res.json();
      setMessage(d.message ?? "Generation failed");
    }
    setGenerating(false);
  }

  if (loading) {
    return (
      <div className="max-w-lg mx-auto p-4 space-y-4 animate-pulse">
        <div className="h-8 bg-surface-strong rounded w-48" />
        <div className="h-64 bg-surface-strong rounded-xl" />
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto p-4 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-display-lg">Weekly Report</h2>
        <div className="flex gap-2">
          {report && (
            <>
              <button onClick={async () => { await fetch("/api/reports/weekly/send", { method: "POST" }); alert("Email sent (or disabled if not configured)"); }}
                className="text-body-sm text-brand-600 border border-brand-300 rounded-full px-3 py-1.5 hover:bg-brand-50 transition-colors">
                Email Report
              </button>
              <button onClick={() => window.open("/api/reports/weekly/export?format=html", "_blank")}
                className="text-body-sm text-brand-600 border border-brand-300 rounded-full px-3 py-1.5 hover:bg-brand-50 transition-colors">
                Export HTML
              </button>
            </>
          )}
          <button onClick={handleGenerate} disabled={generating}
            className="bg-brand-500 text-white rounded-full px-4 py-2 text-body-sm font-medium hover:bg-brand-600 disabled:opacity-50 transition-colors">
            {generating ? "Generating..." : cached ? "Regenerate" : "Generate"}
          </button>
        </div>
      </div>

      {message && !report && (
        <div className="bg-surface rounded-xl p-8 text-center border border-hairline">
          <p className="text-muted">{message}</p>
        </div>
      )}

      {report && (
        <div className="space-y-4">
          {/* Family stats */}
          <div className="bg-canvas rounded-xl border border-hairline shadow-card p-4">
            <h3 className="text-title-sm mb-3">
              {report.weekStart} — {report.weekEnd}
            </h3>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div>
                <p className="text-display-md text-brand-600">{report.familyStats.activeMembers}</p>
                <p className="text-caption text-muted">Active members</p>
              </div>
              <div>
                <p className="text-display-md text-brand-600">{report.familyStats.totalWorkouts}</p>
                <p className="text-caption text-muted">Workouts</p>
              </div>
              <div>
                <p className="text-display-md text-brand-600">{report.familyStats.totalExercises}</p>
                <p className="text-caption text-muted">Exercises</p>
              </div>
            </div>
            {report.familyStats.topAchiever && (
              <p className="text-body-sm text-muted text-center mt-3">
                Top achiever: <span className="font-medium text-ink">{report.familyStats.topAchiever.name}</span> with{" "}
                {report.familyStats.topAchiever.workouts} workouts
              </p>
            )}
          </div>

          {/* Leaderboard */}
          <div className="bg-canvas rounded-xl border border-hairline shadow-card overflow-hidden">
            <div className="px-4 py-3 border-b border-hairline">
              <h3 className="text-title-sm">Leaderboard</h3>
            </div>
            <div className="divide-y divide-hairline">
              {report.leaderboard?.map((m: any) => (
                <div key={m.rank} className="flex items-center gap-3 px-4 py-3">
                  <span className="text-badge text-muted w-6">#{m.rank}</span>
                  <span className="text-body-sm font-medium flex-1">{m.displayName}</span>
                  <span className="text-caption text-muted">
                    {m.workoutsCompleted} workouts · streak {m.currentStreak}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Member summaries */}
          {report.members?.map((m: any) => (
            <div key={m.userId} className="bg-canvas rounded-xl border border-hairline shadow-card p-4">
              <h4 className="text-title-sm mb-2">{m.displayName}</h4>
              <div className="grid grid-cols-2 gap-2 text-body-sm">
                <div><span className="text-muted">Workouts:</span> {m.workoutsCompleted}</div>
                <div><span className="text-muted">Streak:</span> {m.currentStreak} days</div>
                {m.avgWeight && <div><span className="text-muted">Avg weight:</span> {m.avgWeight} kg</div>}
                {m.nutrition?.totalCalories > 0 && (
                  <div><span className="text-muted">Calories:</span> {m.nutrition.totalCalories}</div>
                )}
              </div>
            </div>
          ))}

          {/* Achievements earned this week */}
          {report.achievementsEarned?.length > 0 && (
            <div className="bg-canvas rounded-xl border border-hairline shadow-card p-4">
              <h3 className="text-title-sm mb-2">Achievements Earned</h3>
              <div className="flex flex-wrap gap-2">
                {report.achievementsEarned.map((a: any, i: number) => (
                  <span key={i} className="bg-brand-50 text-brand-700 px-3 py-1 rounded-full text-badge">
                    {a.badge}
                  </span>
                ))}
              </div>
            </div>
          )}

          {generatedAt && (
            <p className="text-caption text-muted text-center">
              Generated {new Date(generatedAt).toLocaleString("en-US")}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
