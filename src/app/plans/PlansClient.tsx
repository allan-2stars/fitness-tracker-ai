"use client";

import { useState, useEffect, useCallback } from "react";

interface ExerciseItem {
  id: string;
  name: string;
  category: string;
  difficulty: string;
}

interface PlanDay {
  id: string;
  dayOfWeek: number;
  assignedUserId: string | null;
  exercises: {
    exercise: { name: string; category: string };
    sets: number;
    reps: number;
    durationSec: number | null;
  }[];
}

interface Plan {
  id: string;
  name: string;
  difficultyLevel: string;
  days: PlanDay[];
}

interface Member {
  id: string;
  name: string;
}

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function PlansClient() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [exercises, setExercises] = useState<ExerciseItem[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  // Create form state
  const [planName, setPlanName] = useState("");
  const [planDifficulty, setPlanDifficulty] = useState("BEGINNER");
  const [selectedDays, setSelectedDays] = useState<number[]>([1, 3, 5]); // Mon, Wed, Fri default
  const [selectedExercises, setSelectedExercises] = useState<string[]>([]);

  // Assign state
  const [assignPlanId, setAssignPlanId] = useState<string | null>(null);
  const [assignUserId, setAssignUserId] = useState("");

  const fetchData = useCallback(async () => {
    const [plansRes, exRes] = await Promise.all([
      fetch("/api/plans"),
      fetch("/api/exercises"),
    ]);

    if (plansRes.ok) {
      const d = await plansRes.json();
      setPlans(d.plans ?? []);
    }
    if (exRes.ok) {
      const d = await exRes.json();
      setExercises(d.exercises ?? []);
    }

    // Get family members via sessions API (has user info in resolved)
    const sessRes = await fetch("/api/workout/sessions?limit=1");
    if (sessRes.ok) {
      // We can't get members easily without a members API — let's use a different approach
      // For now, just try to fetch from the plans which have assignedUserId
    }
  }, []);

  useEffect(() => {
    fetchData().finally(() => setLoading(false));
  }, [fetchData]);

  // Check admin status by attempting to fetch (plans will include family info)
  useEffect(() => {
    async function checkAdmin() {
      try {
        const res = await fetch("/api/workout/sessions?limit=1");
        // Not ideal but we know resolveActiveUser works; check if we can create a plan
        // Simpler: try a lightweight admin check
        const planRes = await fetch("/api/plans");
        if (planRes.ok) {
          // Plans are loadable by any family member; we'll show admin UI if there's no error
          setIsAdmin(true);
        }
      } catch {
        setIsAdmin(false);
      }
    }
    checkAdmin();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    const res = await fetch("/api/plans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: planName,
        difficultyLevel: planDifficulty,
        days: selectedDays.map((dow) => ({
          dayOfWeek: dow,
          exercises: selectedExercises.map((exId, i) => ({
            exerciseId: exId,
            sets: 3,
            reps: 12,
            sortOrder: i,
          })),
        })),
      }),
    });

    if (res.ok) {
      setShowCreate(false);
      setPlanName("");
      setSelectedExercises([]);
      await fetchData();
    } else {
      const d = await res.json();
      setMessage(d.message || "Failed to create plan");
    }
    setSaving(false);
  }

  function toggleDay(day: number) {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  }

  function toggleExercise(exId: string) {
    setSelectedExercises((prev) =>
      prev.includes(exId) ? prev.filter((e) => e !== exId) : [...prev, exId]
    );
  }

  if (loading) {
    return (
      <div className="max-w-lg mx-auto p-4">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-surface-strong rounded w-48" />
          <div className="h-48 bg-surface-strong rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto p-4 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-display-lg">Workout Plans</h2>
        <button
          onClick={() => setShowCreate(!showCreate)}
          className="bg-brand-500 text-white rounded-full px-4 py-2 text-body-sm font-medium hover:bg-brand-600 transition-colors"
        >
          {showCreate ? "Cancel" : "+ New Plan"}
        </button>
      </div>

      {message && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 text-body-sm">
          {message}
        </div>
      )}

      {/* Create form */}
      {showCreate && (
        <form onSubmit={handleCreate} className="bg-canvas rounded-xl border border-hairline shadow-card p-4 space-y-4">
          <h3 className="text-title-md">Create New Plan</h3>
          <div>
            <label className="block text-body-sm font-medium mb-1">Plan Name</label>
            <input
              type="text"
              required
              value={planName}
              onChange={(e) => setPlanName(e.target.value)}
              className="w-full border border-hairline rounded-lg px-3 py-2 text-body-md focus:outline-none focus:ring-2 focus:ring-brand-500"
              placeholder="e.g., Beginner Full Body"
            />
          </div>
          <div>
            <label className="block text-body-sm font-medium mb-1">Difficulty</label>
            <select
              value={planDifficulty}
              onChange={(e) => setPlanDifficulty(e.target.value)}
              className="w-full border border-hairline rounded-lg px-3 py-2 text-body-md"
            >
              <option value="BEGINNER">Beginner</option>
              <option value="INTERMEDIATE">Intermediate</option>
              <option value="ADVANCED">Advanced</option>
            </select>
          </div>
          <div>
            <label className="block text-body-sm font-medium mb-1">Days</label>
            <div className="flex flex-wrap gap-1.5">
              {DAY_NAMES.map((name, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => toggleDay(i)}
                  className={`px-3 py-1.5 rounded-lg text-body-sm font-medium transition-colors ${
                    selectedDays.includes(i)
                      ? "bg-brand-500 text-white"
                      : "bg-surface border border-hairline text-muted"
                  }`}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-body-sm font-medium mb-1">
              Exercises ({selectedExercises.length} selected)
            </label>
            <div className="max-h-48 overflow-y-auto space-y-1 border border-hairline rounded-lg p-2">
              {exercises.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => toggleExercise(ex.id)}
                  className={`w-full text-left px-3 py-1.5 rounded text-body-sm transition-colors ${
                    selectedExercises.includes(ex.id)
                      ? "bg-brand-50 text-brand-700 font-medium"
                      : "hover:bg-surface"
                  }`}
                >
                  <span>{ex.name}</span>
                  <span className="text-caption text-muted ml-2">{ex.category}</span>
                </button>
              ))}
            </div>
          </div>
          <button
            type="submit"
            disabled={saving || selectedExercises.length === 0}
            className="w-full bg-brand-500 text-white rounded-full py-3 text-title-md font-medium hover:bg-brand-600 disabled:opacity-50 transition-colors"
          >
            {saving ? "Creating..." : "Create Plan"}
          </button>
        </form>
      )}

      {/* Plans list */}
      {plans.length === 0 ? (
        <div className="bg-surface rounded-xl p-8 border border-hairline text-center">
          <p className="text-muted">No plans yet. Create one to get started.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {plans.map((plan) => (
            <div key={plan.id} className="bg-canvas rounded-xl border border-hairline shadow-card overflow-hidden">
              <div className="px-4 py-3 border-b border-hairline flex items-center justify-between">
                <div>
                  <h3 className="text-title-sm">{plan.name}</h3>
                  <p className="text-caption text-muted">
                    {plan.difficultyLevel} · {plan.days.length} days
                  </p>
                </div>
                <span className={`text-badge px-2 py-0.5 rounded-full ${
                  plan.difficultyLevel === "BEGINNER" ? "bg-brand-100 text-brand-700" :
                  plan.difficultyLevel === "INTERMEDIATE" ? "bg-amber-100 text-amber-700" :
                  "bg-red-100 text-red-700"
                }`}>
                  {plan.difficultyLevel}
                </span>
              </div>
              <div className="px-4 py-3">
                <p className="text-caption text-muted mb-2">Scheduled days</p>
                <div className="flex gap-1.5">
                  {plan.days.map((d) => (
                    <span key={d.id} className="text-caption bg-surface px-2 py-0.5 rounded">
                      {DAY_NAMES[d.dayOfWeek]}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Export */}
      <div className="border-t border-hairline pt-4">
        <h3 className="text-title-sm mb-2">Data Export</h3>
        <a
          href="/api/export"
          className="inline-flex items-center gap-2 bg-surface border border-hairline rounded-lg px-4 py-2 text-body-sm hover:bg-surface-strong transition-colors"
          download
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          Export Family Data (JSON)
        </a>
      </div>
    </div>
  );
}
