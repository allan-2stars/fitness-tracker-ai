"use client";

import { useState, useEffect, useCallback } from "react";
import { Timer } from "@/components/workout/Timer";
import { useRouter } from "next/navigation";

interface TodayWorkout {
  planName: string;
  difficulty: string;
  exercises: {
    planDayExerciseId: string;
    exerciseId: string;
    name: string;
    description: string | null;
    category: string;
    imageGifUrl: string | null;
    targetSets: number;
    targetReps: number;
    targetDurationSec: number | null;
    sortOrder: number;
  }[];
}

interface SessionSummary {
  id: string;
  startedAt: string;
  completedAt: string | null;
  exercises: {
    exercise: { name: string; category: string };
    sets: { reps: number | null; completed: boolean }[];
  }[];
}

interface ActiveSession {
  id: string;
  startedAt: string;
  planDayId: string | null;
}

interface TimerDraft {
  sessionId: string;
  startedAt: string;
  currentExerciseIndex: number;
  currentSetNum: number;
  completedSets: Record<number, number>;
}

const DRAFT_KEY = "fitness-pega-workout-draft";

export function WorkoutClient() {
  const router = useRouter();
  const [workout, setWorkout] = useState<TodayWorkout | null>(null);
  const [message, setMessage] = useState("");
  const [inSession, setInSession] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionStartedAt, setSessionStartedAt] = useState<string>("");
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(null);
  const [showResume, setShowResume] = useState(false);
  const [draft, setDraft] = useState<TimerDraft | null>(null);

  const fetchToday = useCallback(async () => {
    const res = await fetch("/api/workout/today");
    if (res.ok) {
      const data = await res.json();
      setWorkout(data.workout);
      setMessage(data.message ?? "");
    }
  }, []);

  const fetchSessions = useCallback(async () => {
    const res = await fetch("/api/workout/sessions?limit=5");
    if (res.ok) {
      const data = await res.json();
      setSessions(data.sessions ?? []);
      setActiveSession(data.activeSession ?? null);
    }
  }, []);

  useEffect(() => {
    async function init() {
      setLoading(true);
      await Promise.all([fetchToday(), fetchSessions()]);
      setLoading(false);
    }
    init();
  }, [fetchToday, fetchSessions]);

  // Check for draft in localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        // Only if draft is from today
        const draftAge = Date.now() - new Date(parsed.startedAt).getTime();
        if (draftAge < 86400000 && parsed.sessionId) {
          setDraft(parsed);
        } else {
          localStorage.removeItem(DRAFT_KEY);
        }
      }
    } catch {}
  }, [inSession]);

  async function handleStart() {
    // Create active session
    const res = await fetch("/api/workout/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });

    if (res.ok) {
      const data = await res.json();
      setSessionId(data.session.id);
      setSessionStartedAt(data.session.startedAt);
      setInSession(true);
    }
  }

  async function handleResume() {
    if (activeSession) {
      setSessionId(activeSession.id);
      setSessionStartedAt(activeSession.startedAt);
      setInSession(true);
      setShowResume(false);
    }
  }

  async function handleAbandonResume() {
    if (activeSession) {
      await fetch(`/api/workout/sessions/${activeSession.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "abandoned" }),
      });
    }
    localStorage.removeItem(DRAFT_KEY);
    setActiveSession(null);
    setShowResume(false);
    setDraft(null);
    await fetchSessions();
  }

  async function handleComplete(data: {
    exercises: { exerciseId: string; sortOrder: number; sets: { setNumber: number; reps: number | null; durationSec: number | null; completed: boolean }[] }[];
    startedAt: string;
    completedAt: string;
  }) {
    if (!sessionId) return;

    const res = await fetch(`/api/workout/sessions/${sessionId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: "completed",
        completedAt: data.completedAt,
        exercises: data.exercises.map((e) => ({
          exerciseId: e.exerciseId,
          sortOrder: e.sortOrder,
          sets: e.sets.map((s, i) => ({
            setNumber: s.setNumber || i + 1,
            reps: s.reps,
            durationSec: s.durationSec,
            completed: s.completed,
          })),
        })),
      }),
    });

    if (res.ok) {
      localStorage.removeItem(DRAFT_KEY);
      setInSession(false);
      setSessionId(null);
      setDraft(null);
      await Promise.all([fetchToday(), fetchSessions()]);
      router.refresh();
    }
  }

  async function handleAbandon() {
    if (sessionId) {
      await fetch(`/api/workout/sessions/${sessionId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "abandoned" }),
      });
    }
    localStorage.removeItem(DRAFT_KEY);
    setInSession(false);
    setSessionId(null);
    setDraft(null);
    await fetchSessions();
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
      {/* Resume banner */}
      {(activeSession || draft) && !inSession && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 animate-slide-up">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-title-sm text-amber-800">Unfinished Workout</h4>
              <p className="text-body-sm text-amber-700 mt-0.5">
                You have a workout in progress from{" "}
                {new Date(activeSession?.startedAt || draft?.startedAt || "").toLocaleTimeString("en-US", {
                  hour: "numeric",
                  minute: "2-digit",
                })}.
              </p>
              <div className="flex gap-2 mt-3">
                <button
                  onClick={handleResume}
                  className="bg-amber-500 text-white rounded-lg px-4 py-1.5 text-body-sm font-medium hover:bg-amber-600 transition-colors"
                >
                  Resume
                </button>
                <button
                  onClick={handleAbandonResume}
                  className="text-amber-600 text-body-sm hover:text-amber-700"
                >
                  Discard
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div>
        <p className="text-body-sm text-muted">
          {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
        </p>
        <h2 className="text-display-lg">Today&apos;s Workout</h2>
      </div>

      {/* Empty state */}
      {!workout && (
        <div className="bg-surface rounded-xl p-8 border border-hairline text-center">
          <div className="w-16 h-16 bg-brand-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-brand-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path d="M6.5 6.5v11m11-11v11M3 10h3.5m14 0H17M3 14h3.5m14 0H17M8.5 4h7a2 2 0 012 2v12a2 2 0 01-2 2h-7a2 2 0 01-2-2V6a2 2 0 012-2z" />
            </svg>
          </div>
          <h3 className="text-title-md mb-2">No Workout Assigned</h3>
          <p className="text-body-sm text-muted mb-4">{message}</p>
          <a href="/plans" className="text-body-sm text-brand-600 font-medium hover:underline">
            Go to workout plans →
          </a>
        </div>
      )}

      {/* Workout plan */}
      {workout && (
        <>
          <div className="flex items-center gap-3">
            <span className="text-title-md font-semibold">{workout.planName}</span>
            <span className={`text-badge px-2 py-0.5 rounded-full ${
              workout.difficulty === "BEGINNER" ? "bg-brand-100 text-brand-700" :
              workout.difficulty === "INTERMEDIATE" ? "bg-amber-100 text-amber-700" :
              "bg-red-100 text-red-700"
            }`}>
              {workout.difficulty}
            </span>
          </div>

          {/* Exercise cards */}
          <div className="space-y-3">
            {workout.exercises.map((ex, i) => (
              <div key={ex.planDayExerciseId} className="bg-canvas rounded-xl border border-hairline shadow-card overflow-hidden">
                <div className="flex">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 bg-surface-strong flex items-center justify-center flex-shrink-0">
                    {ex.imageGifUrl ? (
                      <img src={ex.imageGifUrl} alt={ex.name} className="w-full h-full object-cover" loading="lazy" />
                    ) : (
                      <svg className="w-8 h-8 text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                        <path d="M6.5 6.5v11m11-11v11M3 10h3.5m14 0H17M3 14h3.5m14 0H17M8.5 4h7a2 2 0 012 2v12a2 2 0 01-2 2h-7a2 2 0 01-2-2V6a2 2 0 012-2z" />
                      </svg>
                    )}
                  </div>
                  <div className="p-3 flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-title-sm font-semibold truncate">{ex.name}</h4>
                      <span className="text-caption text-muted flex-shrink-0">
                        {i + 1}/{workout.exercises.length}
                      </span>
                    </div>
                    {ex.description && (
                      <p className="text-body-sm text-muted mt-0.5 line-clamp-2">{ex.description}</p>
                    )}
                    <div className="flex items-center gap-3 mt-2 text-caption text-muted">
                      <span>{ex.targetSets} sets</span>
                      {ex.targetDurationSec ? (
                        <span>{ex.targetDurationSec}s</span>
                      ) : (
                        <span>{ex.targetReps} reps</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Start / Resume button */}
          <button
            onClick={activeSession ? handleResume : handleStart}
            className="w-full bg-brand-500 text-white rounded-full py-4 text-title-md font-semibold hover:bg-brand-600 active:bg-brand-700 transition-colors shadow-raised tap-target"
          >
            {activeSession ? "Resume Workout" : "Start Workout"}
          </button>
        </>
      )}

      {/* Recent sessions */}
      {sessions.length > 0 && (
        <div>
          <h3 className="text-title-sm text-muted mb-3">Recent Workouts</h3>
          <div className="space-y-2">
            {sessions.map((s) => (
              <div key={s.id} className="bg-surface rounded-lg px-4 py-3 border border-hairline flex items-center justify-between">
                <div>
                  <p className="text-body-sm font-medium">
                    {new Date(s.startedAt).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
                  </p>
                  <p className="text-caption text-muted">
                    {s.exercises.length} exercises · {" "}
                    {s.exercises.reduce((sum, e) => sum + e.sets.filter((set) => set.completed).length, 0)} sets
                  </p>
                </div>
                <div className="text-brand-500">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path d="M5 13l4 4L19 7" />
                  </svg>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Timer overlay */}
      {inSession && workout && sessionId && (
        <Timer
          sessionId={sessionId}
          exercises={workout.exercises.map((e) => ({
            planDayExerciseId: e.planDayExerciseId,
            exerciseId: e.exerciseId,
            name: e.name,
            targetSets: e.targetSets,
            targetReps: e.targetReps,
            targetDurationSec: e.targetDurationSec,
            sortOrder: e.sortOrder,
          }))}
          startedAt={sessionStartedAt}
          initialDraft={draft ? {
            currentExerciseIndex: draft.currentExerciseIndex,
            currentSetNum: draft.currentSetNum,
            completedSets: draft.completedSets,
          } : null}
          onComplete={handleComplete}
          onAbandon={handleAbandon}
        />
      )}
    </div>
  );
}
