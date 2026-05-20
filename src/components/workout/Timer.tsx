"use client";

import { useState, useRef, useEffect, useCallback } from "react";

interface Exercise {
  planDayExerciseId: string;
  exerciseId: string;
  name: string;
  targetSets: number;
  targetReps: number;
  targetDurationSec: number | null;
  sortOrder: number;
}

interface SetLog {
  setNumber: number;
  reps: number | null;
  durationSec: number | null;
  completed: boolean;
}

interface ExerciseLog {
  exerciseId: string;
  sortOrder: number;
  sets: SetLog[];
}

interface WorkoutLogData {
  exercises: ExerciseLog[];
  startedAt: string;
  completedAt: string;
}

type TimerPhase = "EXERCISE" | "REST" | "COMPLETE";

const STORAGE_KEY = "fitness-pega-workout-draft";
const REST_DURATION = 60;

function beep() {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = 880;
    osc.type = "sine";
    gain.gain.value = 0.3;
    osc.start();
    osc.stop(ctx.currentTime + 0.15);
  } catch {}
}

interface TimerProps {
  sessionId: string;
  exercises: Exercise[];
  startedAt: string;
  initialDraft?: {
    currentExerciseIndex: number;
    currentSetNum: number;
    completedSets: Record<number, number>; // exerciseIndex -> sets completed
  } | null;
  onComplete: (data: WorkoutLogData) => Promise<void>;
  onAbandon: () => Promise<void>;
}

export function Timer({ sessionId, exercises, startedAt, initialDraft, onComplete, onAbandon }: TimerProps) {
  const sessionStartRef = useRef<number>(new Date(startedAt).getTime());
  const exerciseLogsRef = useRef<ExerciseLog[]>(
    exercises.map((e) => ({
      exerciseId: e.exerciseId,
      sortOrder: e.sortOrder,
      sets: [],
    }))
  );

  const [phase, setPhase] = useState<TimerPhase>("EXERCISE");
  const [currentExerciseIdx, setCurrentExerciseIdx] = useState(initialDraft?.currentExerciseIndex ?? 0);
  const [currentSetNum, setCurrentSetNum] = useState(initialDraft?.currentSetNum ?? 1);
  const [timeLeft, setTimeLeft] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [saving, setSaving] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Track completed sets per exercise for draft persistence
  const completedSetsRef = useRef<Record<number, number>>(initialDraft?.completedSets ?? {});

  // Restore completed sets from initial draft
  useEffect(() => {
    if (initialDraft?.completedSets) {
      // Pre-fill exercise logs for completed sets
      for (const [exIdx, setCount] of Object.entries(initialDraft.completedSets)) {
        const idx = parseInt(exIdx);
        const log = exerciseLogsRef.current[idx];
        if (log) {
          for (let s = 0; s < setCount; s++) {
            log.sets.push({
              setNumber: s + 1,
              reps: exercises[idx]?.targetReps ?? 0,
              durationSec: exercises[idx]?.targetDurationSec ?? null,
              completed: true,
            });
          }
        }
      }
    }
  }, [initialDraft]);

  const currentExercise = exercises[currentExerciseIdx];
  const isTimeBased = !!currentExercise?.targetDurationSec;

  // Initialize timer for current exercise
  const initTimer = useCallback(() => {
    if (!currentExercise) return;
    const duration = isTimeBased
      ? currentExercise.targetDurationSec!
      : currentExercise.targetReps * 3;
    setTimeLeft(duration);
    completedSetsRef.current[currentExerciseIdx] = completedSetsRef.current[currentExerciseIdx] ?? 0;
  }, [currentExercise, isTimeBased, currentExerciseIdx]);

  // Persist draft to localStorage
  const saveDraft = useCallback(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        sessionId,
        startedAt,
        currentExerciseIndex: currentExerciseIdx,
        currentSetNum,
        completedSets: completedSetsRef.current,
        phase,
        timeLeft,
      }));
    } catch {}
  }, [sessionId, startedAt, currentExerciseIdx, currentSetNum, phase, timeLeft]);

  // Initialize timer when exercise changes
  useEffect(() => {
    if (phase !== "COMPLETE" && currentExercise && timeLeft === 0) {
      initTimer();
    }
  }, [currentExercise, currentExerciseIdx, phase, timeLeft, initTimer]);

  // Timer tick
  useEffect(() => {
    if (isPaused || phase === "COMPLETE") {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) return 0;
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPaused, phase]);

  // Save draft periodically
  useEffect(() => {
    const interval = setInterval(saveDraft, 5000);
    return () => clearInterval(interval);
  }, [saveDraft]);

  // visibilitychange — recalculate elapsed from session start
  useEffect(() => {
    function handleVisibility() {
      if (document.hidden) {
        setIsPaused(true);
      } else {
        // Recalculate: the timer target hasn't changed, we just resume from pause
        setIsPaused(false);
      }
    }
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  // Time's up — transition
  useEffect(() => {
    if (timeLeft > 0 || isPaused || phase === "COMPLETE") return;

    if (phase === "EXERCISE") {
      const log = exerciseLogsRef.current[currentExerciseIdx];
      if (log) {
        log.sets.push({
          setNumber: currentSetNum,
          reps: isTimeBased ? null : currentExercise?.targetReps ?? 0,
          durationSec: isTimeBased ? (currentExercise?.targetDurationSec ?? 0) : null,
          completed: true,
        });
        completedSetsRef.current[currentExerciseIdx] = (completedSetsRef.current[currentExerciseIdx] ?? 0) + 1;
      }

      beep();

      if (currentSetNum < currentExercise.targetSets) {
        setCurrentSetNum((s) => s + 1);
        setPhase("REST");
        setTimeLeft(REST_DURATION);
        saveDraft();
      } else {
        const nextIdx = currentExerciseIdx + 1;
        if (nextIdx < exercises.length) {
          setCurrentExerciseIdx(nextIdx);
          setCurrentSetNum(1);
          setPhase("EXERCISE");
          setTimeLeft(0);
          saveDraft();
        } else {
          setPhase("COMPLETE");
          localStorage.removeItem(STORAGE_KEY);
        }
      }
    } else if (phase === "REST") {
      beep();
      setPhase("EXERCISE");
      setTimeLeft(0);
      saveDraft();
    }
  }, [timeLeft, isPaused, phase]);

  async function handleComplete() {
    setSaving(true);
    try {
      await onComplete({
        exercises: exerciseLogsRef.current,
        startedAt,
        completedAt: new Date().toISOString(),
      });
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      setSaving(false);
    }
  }

  async function handleAbandon() {
    localStorage.removeItem(STORAGE_KEY);
    await onAbandon();
  }

  function formatTime(sec: number): string {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  }

  if (phase === "COMPLETE") {
    return (
      <div className="fixed inset-0 z-50 bg-canvas flex items-center justify-center">
        <div className="text-center max-w-sm p-6 animate-scale-in">
          <div className="w-20 h-20 bg-brand-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-10 h-10 text-brand-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-display-lg mb-2">Workout Complete!</h2>
          <p className="text-muted mb-6">
            {exercises.length} exercises · {exercises.reduce((s, e) => s + e.targetSets, 0)} sets
          </p>
          <button
            onClick={handleComplete}
            disabled={saving}
            className="w-full bg-brand-500 text-white rounded-full py-3 text-title-md font-medium hover:bg-brand-600 disabled:opacity-50 transition-colors"
          >
            {saving ? "Saving..." : "Save & Finish"}
          </button>
          <button onClick={handleAbandon} className="mt-3 text-body-sm text-muted hover:text-ink">
            Discard
          </button>
        </div>
      </div>
    );
  }

  const completedInThisExercise = completedSetsRef.current[currentExerciseIdx] ?? 0;
  const progress = ((currentSetNum - 1 + completedInThisExercise) / currentExercise?.targetSets) * 100;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900 text-white flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 h-14 safe-top">
        <button onClick={handleAbandon} className="text-sm text-slate-400 hover:text-white tap-target">
          End
        </button>
        <span className="text-sm font-medium text-slate-300">
          {currentExerciseIdx + 1} / {exercises.length}
        </span>
        <button
          onClick={() => setIsPaused(!isPaused)}
          className="text-sm font-medium text-brand-400 hover:text-brand-300 tap-target"
        >
          {isPaused ? "Resume" : "Pause"}
        </button>
      </div>

      {/* Main */}
      <div className="flex-1 flex flex-col items-center justify-center px-4">
        <div className={`text-sm font-medium mb-2 ${phase === "REST" ? "text-amber-400" : "text-brand-400"}`}>
          {phase === "REST" ? "Rest" : currentExercise?.name}
        </div>

        <div className="font-timer text-7xl font-bold mb-6 tracking-tight">
          {formatTime(timeLeft)}
        </div>

        {currentExercise && (
          <div className="text-center space-y-1">
            <p className="text-slate-300 text-lg">
              Set {currentSetNum} of {currentExercise.targetSets}
            </p>
            {!isTimeBased && <p className="text-slate-400">Target: {currentExercise.targetReps} reps</p>}
            {isTimeBased && <p className="text-slate-400">Target: {currentExercise.targetDurationSec}s</p>}
          </div>
        )}

        {/* Progress dots */}
        <div className="flex gap-2 mt-8">
          {exercises.map((ex, i) => (
            <div
              key={i}
              className={`w-2 h-2 rounded-full ${
                i < currentExerciseIdx ? "bg-brand-400" :
                i === currentExerciseIdx ? "bg-white" : "bg-slate-600"
              }`}
            />
          ))}
        </div>

        {currentExercise && currentExercise.targetSets > 1 && (
          <div className="w-64 h-1 bg-slate-700 rounded-full mt-6 overflow-hidden">
            <div
              className="h-full bg-brand-400 rounded-full transition-all duration-300"
              style={{ width: `${Math.min(100, progress)}%` }}
            />
          </div>
        )}
      </div>

      {/* Skip */}
      <footer className="pb-8 px-4 safe-bottom text-center">
        <button
          onClick={() => {
            const log = exerciseLogsRef.current[currentExerciseIdx];
            if (log) {
              log.sets.push({
                setNumber: currentSetNum,
                reps: null,
                durationSec: null,
                completed: false,
              });
            }

            if (currentSetNum < currentExercise.targetSets) {
              setCurrentSetNum((s) => s + 1);
              setPhase("REST");
              setTimeLeft(REST_DURATION);
            } else {
              const nextIdx = currentExerciseIdx + 1;
              if (nextIdx < exercises.length) {
                setCurrentExerciseIdx(nextIdx);
                setCurrentSetNum(1);
                setPhase("EXERCISE");
                setTimeLeft(0);
              } else {
                setPhase("COMPLETE");
                localStorage.removeItem(STORAGE_KEY);
              }
            }
          }}
          className="text-slate-500 hover:text-slate-300 text-sm tap-target mx-auto"
        >
          Skip
        </button>
      </footer>

      {isPaused && (
        <div className="absolute inset-0 bg-black/50 flex items-center justify-center animate-fade-in">
          <div className="text-center">
            <p className="text-2xl font-bold mb-4">Paused</p>
            <button
              onClick={() => setIsPaused(false)}
              className="bg-brand-500 text-white rounded-full px-8 py-3 text-lg font-medium tap-target"
            >
              Resume
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
