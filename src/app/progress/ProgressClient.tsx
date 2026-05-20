"use client";

import { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";

// ---------------------------------------------------------------------------
// Tab definitions
// ---------------------------------------------------------------------------

const TABS = [
  { key: "overview", label: "Overview" },
  { key: "history", label: "History" },
  { key: "measurements", label: "Measurements" },
  { key: "leaderboard", label: "Leaderboard" },
] as const;

type TabKey = typeof TABS[number]["key"];

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface StreakInfo {
  currentStreak: number;
  longestStreak: number;
}

interface Badge {
  id: string;
  badgeKey: string;
  earnedAt: string;
}

// For display, badges have labels
const BADGE_LABELS: Record<string, string> = {
  FIRST_WORKOUT: "First Workout",
  THREE_DAY_STREAK: "3-Day Streak",
  SEVEN_DAY_STREAK: "7-Day Streak",
  TEN_WORKOUTS: "10 Workouts",
};

interface TrendPoint {
  date: string;
  avg: number;
  min: number;
  max: number;
  count: number;
}

interface SessionSummary {
  id: string;
  startedAt: string;
  completedAt: string | null;
  status: string;
  exerciseCount: number;
  setCount: number;
  exercises: { name: string; completedSets: number; totalSets: number }[];
}

interface MeasurementLog {
  id: string;
  userId: string;
  date: string;
  weight: number | null;
  waist: number | null;
  notes: string | null;
}

interface LeaderboardMember {
  userId: string;
  displayName: string;
  completedSessions: number;
  rank: number;
  isActiveProfile: boolean;
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export function ProgressClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const tab = (searchParams.get("tab") as TabKey) ?? "overview";

  function switchTab(key: TabKey) {
    router.push(`/progress?tab=${key}`, { scroll: false });
  }

  return (
    <div className="max-w-lg mx-auto p-4 space-y-6">
      <h2 className="text-display-lg">Progress</h2>

      {/* Tab bar */}
      <div className="flex gap-1 bg-surface rounded-lg p-1">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => switchTab(t.key)}
            className={`flex-1 py-2 text-body-sm font-medium rounded-md transition-colors ${
              tab === t.key
                ? "bg-canvas text-brand-600 shadow-sm"
                : "text-muted hover:text-ink"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === "overview" && <OverviewTab />}
      {tab === "history" && <HistoryTab />}
      {tab === "measurements" && <MeasurementsTab />}
      {tab === "leaderboard" && <LeaderboardTab />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Overview Tab
// ---------------------------------------------------------------------------

function OverviewTab() {
  const [streak, setStreak] = useState<StreakInfo | null>(null);
  const [weeklySessions, setWeeklySessions] = useState(0);
  const [totalWorkouts, setTotalWorkouts] = useState(0);
  const [latestMeasurement, setLatestMeasurement] = useState<MeasurementLog | null>(null);
  const [trend, setTrend] = useState<TrendPoint[] | null>(null);
  const [badges, setBadges] = useState<Badge[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const [sessionsRes, measureRes, trendRes, badgeRes, streakRes, lbRes] = await Promise.all([
        fetch("/api/workout/sessions?status=completed&limit=1&page=1"),
        fetch("/api/measurements?limit=1"),
        fetch("/api/measurements/trends?range=30d&bucket=day"),
        fetch("/api/achievements"),
        fetch("/api/streak"),
        fetch("/api/leaderboard?period=week"),
      ]);

      if (streakRes.ok) {
        const d = await streakRes.json();
        setStreak({ currentStreak: d.currentStreak, longestStreak: d.longestStreak });
      }

      if (sessionsRes.ok) {
        const d = await sessionsRes.json();
        setTotalWorkouts(d.pagination?.total ?? 0);
      }

      if (lbRes.ok) {
        const d = await lbRes.json();
        const me = d.members?.find((m: any) => m.isActiveProfile);
        setWeeklySessions(me?.completedSessions ?? 0);
      }

      if (measureRes.ok) {
        const d = await measureRes.json();
        setLatestMeasurement(d.logs?.[0] ?? null);
      }
      if (trendRes.ok) {
        const d = await trendRes.json();
        setTrend(d.points ?? null);
      }
      if (badgeRes.ok) {
        const d = await badgeRes.json();
        setBadges(d.badges ?? []);
      }

      setLoading(false);
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-24 bg-surface-strong rounded-xl" />
        <div className="h-16 bg-surface-strong rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Streak card */}
      <div className="bg-canvas rounded-xl border border-hairline shadow-card p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-body-sm text-muted">Current Streak</p>
            <p className="text-display-xl text-brand-600">
              {streak?.currentStreak ?? 0} {streak?.currentStreak === 1 ? "day" : "days"}
            </p>
            {streak?.longestStreak ? (
              <p className="text-caption text-muted">Best: {streak.longestStreak} days</p>
            ) : null}
          </div>
          <span className="text-5xl">{streak?.currentStreak ? "🔥" : "💪"}</span>
        </div>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-canvas rounded-xl border border-hairline shadow-card p-4 text-center">
          <p className="text-display-md text-brand-600">{weeklySessions}</p>
          <p className="text-caption text-muted">This week</p>
        </div>
        <div className="bg-canvas rounded-xl border border-hairline shadow-card p-4 text-center">
          <p className="text-display-md text-brand-600">{totalWorkouts}</p>
          <p className="text-caption text-muted">Total workouts</p>
        </div>
      </div>

      {/* Latest measurement */}
      {latestMeasurement && (
        <div className="bg-canvas rounded-xl border border-hairline shadow-card p-4">
          <p className="text-body-sm text-muted mb-1">Latest Measurement</p>
          <div className="flex items-baseline gap-2">
            <p className="text-display-md">{latestMeasurement.weight} kg</p>
            <p className="text-caption text-muted">
              {new Date(latestMeasurement.date).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
              })}
            </p>
          </div>
          {latestMeasurement.waist && (
            <p className="text-body-sm text-muted mt-1">Waist: {latestMeasurement.waist} cm</p>
          )}
          {trend && trend.length >= 2 && (
            <MiniTrendLine points={trend} />
          )}
        </div>
      )}

      {!latestMeasurement && (
        <div className="bg-surface rounded-xl p-6 text-center border border-hairline">
          <p className="text-body-sm text-muted">No measurements yet. Add one in the Measurements tab.</p>
        </div>
      )}

      {/* Recent badges */}
      {badges.length > 0 && (
        <div className="bg-canvas rounded-xl border border-hairline shadow-card p-4">
          <p className="text-body-sm font-medium mb-3">Achievements</p>
          <div className="flex flex-wrap gap-2">
            {badges.slice(0, 5).map((b) => (
              <span
                key={b.id}
                className="bg-brand-50 text-brand-700 px-3 py-1 rounded-full text-badge"
              >
                {BADGE_LABELS[b.badgeKey] ?? b.badgeKey}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Mini trend sparkline (simple line chart without Recharts for overview)
// ---------------------------------------------------------------------------

function MiniTrendLine({ points }: { points: TrendPoint[] }) {
  const values = points.map((p) => p.avg);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const height = 40;
  const width = points.length * 8;

  const pathD = points
    .map((p, i) => {
      const x = i * 8;
      const y = height - ((p.avg - min) / range) * height;
      return `${i === 0 ? "M" : "L"} ${x} ${y}`;
    })
    .join(" ");

  return (
    <div className="mt-2">
      <p className="text-caption text-muted mb-1">Weight trend (30d)</p>
      <svg width={width} height={height} className="overflow-visible">
        <path d={pathD} fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </div>
  );
}

// ---------------------------------------------------------------------------
// History Tab
// ---------------------------------------------------------------------------

function HistoryTab() {
  const [data, setData] = useState<{
    sessions: SessionSummary[];
    pagination: { page: number; total: number; totalPages: number };
  } | null>(null);
  const [page, setPage] = useState(1);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const res = await fetch(`/api/workout/sessions?page=${page}&limit=20&status=completed`);
      if (res.ok) {
        setData(await res.json());
      }
      setLoading(false);
    }
    load();
  }, [page]);

  if (loading) {
    return <div className="space-y-3 animate-pulse">
      {[1,2,3].map((i) => <div key={i} className="h-16 bg-surface-strong rounded-lg" />)}
    </div>;
  }

  if (!data || data.sessions.length === 0) {
    return (
      <div className="bg-surface rounded-xl p-8 text-center border border-hairline">
        <p className="text-muted">No completed workouts yet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        {data.sessions.map((s) => (
          <button
            key={s.id}
            onClick={() => setDetailId(detailId === s.id ? null : s.id)}
            className="w-full text-left bg-canvas rounded-lg border border-hairline px-4 py-3 hover:border-brand-300 transition-colors"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-body-sm font-medium">
                  {s.exerciseCount} exercises · {s.setCount} sets
                </p>
                <p className="text-caption text-muted">
                  {new Date(s.completedAt ?? s.startedAt).toLocaleDateString("en-US", {
                    weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
                  })}
                </p>
              </div>
              <svg
                className={`w-5 h-5 text-muted transition-transform ${detailId === s.id ? "rotate-180" : ""}`}
                fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
              >
                <path d="M6 9l6 6 6-6" />
              </svg>
            </div>

            {detailId === s.id && (
              <div className="mt-3 pt-3 border-t border-hairline space-y-1">
                {s.exercises.map((e, i) => (
                  <div key={i} className="flex items-center justify-between text-body-sm">
                    <span className="text-ink">{e.name}</span>
                    <span className="text-muted">
                      {e.completedSets}/{e.totalSets} sets
                    </span>
                  </div>
                ))}
              </div>
            )}
          </button>
        ))}
      </div>

      {/* Pagination */}
      {data.pagination.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="text-body-sm text-brand-600 disabled:text-muted tap-target"
          >
            Previous
          </button>
          <span className="text-caption text-muted">
            {page} / {data.pagination.totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(data.pagination.totalPages, p + 1))}
            disabled={page >= data.pagination.totalPages}
            className="text-body-sm text-brand-600 disabled:text-muted tap-target"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Measurements Tab
// ---------------------------------------------------------------------------

function MeasurementsTab() {
  const [logs, setLogs] = useState<MeasurementLog[]>([]);
  const [trend, setTrend] = useState<TrendPoint[] | null>(null);
  const [form, setForm] = useState({ weight: "", waist: "", notes: "" });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    const [logsRes, trendRes] = await Promise.all([
      fetch("/api/measurements?limit=20"),
      fetch("/api/measurements/trends?range=90d&bucket=week"),
    ]);
    if (logsRes.ok) {
      const d = await logsRes.json();
      setLogs(d.logs ?? []);
    }
    if (trendRes.ok) {
      const d = await trendRes.json();
      setTrend(d.points ?? null);
    }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    const res = await fetch("/api/measurements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        weight: parseFloat(form.weight),
        waist: form.waist ? parseFloat(form.waist) : null,
        notes: form.notes || null,
      }),
    });

    if (res.ok) {
      setForm({ weight: "", waist: "", notes: "" });
      setMessage("Saved!");
      await fetchData();
    } else {
      const d = await res.json();
      setMessage(d.message ?? "Failed to save");
    }
    setSaving(false);
  }

  if (loading) {
    return <div className="space-y-4 animate-pulse">
      <div className="h-16 bg-surface-strong rounded-xl" />
    </div>;
  }

  return (
    <div className="space-y-6">
      {/* Log form */}
      <form onSubmit={handleSubmit} className="bg-canvas rounded-xl border border-hairline shadow-card p-4 space-y-3">
        <h3 className="text-title-sm">Log Measurement</h3>
        <div>
          <label className="block text-body-sm font-medium mb-1">Body Weight (kg) *</label>
          <input
            type="number"
            step="0.1"
            min="10"
            max="300"
            required
            value={form.weight}
            onChange={(e) => setForm({ ...form, weight: e.target.value })}
            className="w-full border border-hairline rounded-lg px-3 py-2 text-body-md focus:outline-none focus:ring-2 focus:ring-brand-500"
            placeholder="82.4"
          />
        </div>
        <div>
          <label className="block text-body-sm font-medium mb-1">Waist (cm)</label>
          <input
            type="number"
            step="0.1"
            min="20"
            max="200"
            value={form.waist}
            onChange={(e) => setForm({ ...form, waist: e.target.value })}
            className="w-full border border-hairline rounded-lg px-3 py-2 text-body-md focus:outline-none focus:ring-2 focus:ring-brand-500"
            placeholder="90"
          />
        </div>
        <div>
          <label className="block text-body-sm font-medium mb-1">Notes</label>
          <input
            type="text"
            maxLength={500}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="w-full border border-hairline rounded-lg px-3 py-2 text-body-md focus:outline-none focus:ring-2 focus:ring-brand-500"
            placeholder="Morning, before breakfast"
          />
        </div>
        {message && (
          <div className={`text-body-sm ${message === "Saved!" ? "text-brand-600" : "text-red-600"}`}>
            {message}
          </div>
        )}
        <button
          type="submit"
          disabled={saving}
          className="w-full bg-brand-500 text-white rounded-full py-3 text-title-sm font-medium hover:bg-brand-600 disabled:opacity-50 transition-colors tap-target"
        >
          {saving ? "Saving..." : "Save Measurement"}
        </button>
      </form>

      {/* Trend chart */}
      {trend && trend.length >= 2 && (
        <div className="bg-canvas rounded-xl border border-hairline shadow-card p-4">
          <h3 className="text-title-sm mb-3">Weight Trend (90d)</h3>
          <SimpleLineChart points={trend} />
        </div>
      )}

      {trend && trend.length === 0 && (
        <div className="bg-surface rounded-xl p-6 text-center border border-hairline">
          <p className="text-body-sm text-muted">Log your first measurement to see trends.</p>
        </div>
      )}

      {/* History */}
      {logs.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-title-sm">History</h3>
          {logs.map((l) => (
            <div key={l.id} className="bg-canvas rounded-lg border border-hairline px-4 py-3 flex items-center justify-between">
              <div>
                <p className="text-body-sm font-medium">{l.weight} kg</p>
                <p className="text-caption text-muted">
                  {new Date(l.date).toLocaleDateString("en-US", {
                    month: "short", day: "numeric", year: "numeric",
                  })}
                  {l.waist ? ` · ${l.waist} cm waist` : ""}
                </p>
              </div>
              {l.notes && <p className="text-caption text-muted truncate max-w-[120px]">{l.notes}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// Simple SVG line chart (no Recharts dependency in bundle for overview)
function SimpleLineChart({ points }: { points: TrendPoint[] }) {
  const values = points.map((p) => p.avg);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const h = 120;
  const w = 300;
  const padX = 10;
  const padY = 10;
  const chartW = w - padX * 2;
  const chartH = h - padY * 2;

  const pathD = points
    .map((p, i) => {
      const x = padX + (i / Math.max(points.length - 1, 1)) * chartW;
      const y = padY + chartH - ((p.avg - min) / range) * chartH;
      return `${i === 0 ? "M" : "L"} ${x} ${y}`;
    })
    .join(" ");

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-32">
      {/* Gridline */}
      <line x1={padX} y1={padY + chartH} x2={w - padX} y2={padY + chartH} stroke="#e2e8f0" strokeWidth="1" />
      <line x1={padX} y1={padY} x2={w - padX} y2={padY} stroke="#e2e8f0" strokeWidth="1" />
      {/* Data */}
      <path d={pathD} fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      {/* Max/Min labels */}
      <text x={padX} y={padY + 4} fontSize="8" fill="#94a3b8">{max.toFixed(1)}</text>
      <text x={padX} y={padY + chartH - 2} fontSize="8" fill="#94a3b8">{min.toFixed(1)}</text>
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Leaderboard Tab
// ---------------------------------------------------------------------------

function LeaderboardTab() {
  const [period, setPeriod] = useState<"week" | "month">("week");
  const [members, setMembers] = useState<LeaderboardMember[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const res = await fetch(`/api/leaderboard?period=${period}`);
      if (res.ok) {
        const d = await res.json();
        setMembers(d.members ?? []);
      }
      setLoading(false);
    }
    load();
  }, [period]);

  if (loading) {
    return <div className="space-y-3 animate-pulse">
      {[1,2,3].map((i) => <div key={i} className="h-12 bg-surface-strong rounded-lg" />)}
    </div>;
  }

  return (
    <div className="space-y-4">
      {/* Period toggle */}
      <div className="flex gap-2">
        <button
          onClick={() => setPeriod("week")}
          className={`px-4 py-1.5 rounded-full text-body-sm font-medium transition-colors ${
            period === "week" ? "bg-brand-500 text-white" : "bg-surface border border-hairline text-muted"
          }`}
        >
          This Week
        </button>
        <button
          onClick={() => setPeriod("month")}
          className={`px-4 py-1.5 rounded-full text-body-sm font-medium transition-colors ${
            period === "month" ? "bg-brand-500 text-white" : "bg-surface border border-hairline text-muted"
          }`}
        >
          This Month
        </button>
      </div>

      {members.length === 0 ? (
        <div className="bg-surface rounded-xl p-8 text-center border border-hairline">
          <p className="text-muted">No completed workouts this {period}.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {members.map((m) => (
            <div
              key={m.userId}
              className={`bg-canvas rounded-lg border px-4 py-3 flex items-center justify-between ${
                m.isActiveProfile ? "border-brand-300 bg-brand-50" : "border-hairline"
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="text-badge text-muted w-6">#{m.rank}</span>
                <span className={`text-body-sm font-medium ${m.isActiveProfile ? "text-brand-700" : ""}`}>
                  {m.displayName}
                  {m.isActiveProfile ? " (you)" : ""}
                </span>
              </div>
              <span className="text-body-sm font-medium">
                {m.completedSessions} {m.completedSessions === 1 ? "session" : "sessions"}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
