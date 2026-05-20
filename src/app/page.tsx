import { auth, signOut } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { TopNav } from "@/components/layout/TopNav";
import { BottomNav } from "@/components/layout/BottomNav";
import Link from "next/link";

export default async function HomePage() {
  const session = await auth();

  if (!session?.user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-surface">
        <div className="text-center max-w-md">
          <h1 className="text-display-lg text-brand-600 mb-2">Fitness-Pega</h1>
          <p className="text-muted mb-8">Family fitness, together.</p>
          <Link
            href="/login"
            className="inline-block bg-brand-500 text-white rounded-full py-3 px-8 text-title-md hover:bg-brand-600 transition-colors"
          >
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email! },
    include: {
      family: { include: { members: { select: { id: true, name: true, avatarUrl: true, role: true } } } },
    },
  });

  if (!user?.family) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-surface">
        <div className="text-center max-w-md w-full">
          <h1 className="text-display-lg text-brand-600 mb-2">Welcome, {user?.name}</h1>
          <p className="text-muted mb-8">
            You need to create or join a family group to get started.
          </p>
          <div className="space-y-4">
            <Link
              href="/family/create"
              className="block w-full bg-brand-500 text-white rounded-full py-3 px-6 text-title-md hover:bg-brand-600 transition-colors"
            >
              Create Family Group
            </Link>
            <Link
              href="/family/join"
              className="block w-full border-2 border-brand-500 text-brand-600 rounded-full py-3 px-6 text-title-md hover:bg-brand-50 transition-colors"
            >
              Join Family Group
            </Link>
          </div>
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/login" });
            }}
            className="mt-6"
          >
            <button type="submit" className="text-body-sm text-muted hover:text-ink">
              Sign out
            </button>
          </form>
        </div>
      </div>
    );
  }

  // User has a family — show the full app
  const today = new Date().toLocaleDateString("en-US", { weekday: "long" });

  // Fetch streak and recent session
  const [streak, recentSession] = await Promise.all([
    prisma.streak.findUnique({ where: { userId: user.id } }),
    prisma.workoutSession.findFirst({
      where: { userId: user.id },
      orderBy: { startedAt: "desc" },
      select: {
        id: true,
        startedAt: true,
        completedAt: true,
        exercises: {
          select: {
            exercise: { select: { name: true } },
            sets: { select: { completed: true } },
          },
        },
      },
    }),
  ]);

  // Weekly leaderboard data
  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - weekStart.getDay()); // Sunday
  weekStart.setHours(0, 0, 0, 0);

  const memberCounts = await prisma.workoutSession.groupBy({
    by: ["userId"],
    where: {
      user: { familyId: user.family.id },
      status: "completed",
      completedAt: { gte: weekStart },
    },
    _count: { id: true },
  });

  const leaderboard = user.family.members.map((m) => {
    const count = memberCounts.find((c) => c.userId === m.id)?._count.id ?? 0;
    return { id: m.id, name: m.name, sessions: count };
  }).sort((a, b) => b.sessions - a.sessions);

  // Reminder checks — "due today" cards
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const weekMeasurementStart = new Date();
  weekMeasurementStart.setDate(weekMeasurementStart.getDate() - weekMeasurementStart.getDay());
  weekMeasurementStart.setHours(0, 0, 0, 0);

  const [todayWorkout, todayFood, thisWeekMeasurement] = await Promise.all([
    prisma.workoutSession.findFirst({
      where: { userId: user.id, status: "completed", completedAt: { gte: todayStart } },
      select: { id: true },
    }),
    prisma.foodLog.findFirst({
      where: { userId: user.id, date: { gte: todayStart } },
      select: { id: true },
    }),
    prisma.measurementLog.findFirst({
      where: { userId: user.id, date: { gte: weekMeasurementStart } },
      select: { id: true },
    }),
  ]);

  const shouldWorkout = !todayWorkout;
  const shouldLogNutrition = !todayFood;
  const shouldMeasure = !thisWeekMeasurement;

  const todayDow = new Date().getDay();
  const todayPlanDay = await prisma.planDay.findFirst({
    where: {
      dayOfWeek: todayDow,
      plan: { familyId: user.family.id },
      OR: [{ assignedUserId: user.id }, { assignedUserId: null }],
    },
    include: {
      plan: { select: { name: true } },
      exercises: { select: { id: true } },
    },
    orderBy: { plan: { createdAt: "desc" } },
  });

  return (
    <>
      <TopNav
        currentUser={{
          id: user.id,
          name: user.name,
          avatarUrl: user.avatarUrl,
          role: user.role,
        }}
        familyMembers={user.family.members.map((m) => ({
          id: m.id,
          name: m.name,
          avatarUrl: m.avatarUrl,
          role: m.role,
        }))}
      />
      <main className="pb-20 md:pb-8">
        <div className="max-w-lg mx-auto p-4 space-y-6">
          {/* Streak + greeting */}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-body-sm text-muted">Happy {today}</p>
              <h2 className="text-display-md text-ink">Let&apos;s go, {user.name}!</h2>
            </div>
            <div className="text-center">
              <span className="text-display-xl text-brand-500">{streak?.currentStreak ? "🔥" : "💪"}</span>
              <p className="text-badge text-brand-600 bg-brand-50 rounded-full px-3 py-1">
                {streak?.currentStreak
                  ? `${streak.currentStreak} day streak`
                  : "Start today!"}
              </p>
              {streak?.longestStreak && streak.longestStreak > 0 && (
                <p className="text-caption text-muted mt-0.5">
                  Best: {streak.longestStreak} days
                </p>
              )}
            </div>
          </div>

          {/* Today's Workout Card */}
          <Link href="/workout" className="block bg-surface rounded-xl p-6 border border-hairline text-center hover:border-brand-300 transition-colors">
            <div className="w-16 h-16 bg-brand-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-brand-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path d="M6.5 6.5v11m11-11v11M3 10h3.5m14 0H17M3 14h3.5m14 0H17M8.5 4h7a2 2 0 012 2v12a2 2 0 01-2 2h-7a2 2 0 01-2-2V6a2 2 0 012-2z" />
              </svg>
            </div>
            <h3 className="text-title-md mb-1">Today&apos;s Workout</h3>
            {todayPlanDay ? (
              <p className="text-body-sm text-muted">
                {todayPlanDay.plan.name} — {todayPlanDay.exercises.length} exercises ready
              </p>
            ) : (
              <p className="text-body-sm text-muted">
                No workout assigned yet. Ask your family admin to set one up!
              </p>
            )}
          </Link>

          {/* Reminder cards */}
          {(shouldWorkout || shouldLogNutrition || shouldMeasure) && (
            <div className="space-y-2">
              <p className="text-caption text-muted font-medium">Due today</p>
              {shouldWorkout && (
                <Link href="/workout" className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 hover:bg-amber-100 transition-colors">
                  <span className="text-lg">🏋️</span>
                  <div className="flex-1">
                    <p className="text-body-sm font-medium text-amber-800">Workout not completed</p>
                    <p className="text-caption text-amber-600">Start today&apos;s session</p>
                  </div>
                  <svg className="w-5 h-5 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M9 5l7 7-7 7" /></svg>
                </Link>
              )}
              {shouldLogNutrition && (
                <Link href="/nutrition" className="flex items-center gap-3 bg-green-50 border border-green-200 rounded-lg px-4 py-3 hover:bg-green-100 transition-colors">
                  <span className="text-lg">🥗</span>
                  <div className="flex-1">
                    <p className="text-body-sm font-medium text-green-800">No nutrition logged today</p>
                    <p className="text-caption text-green-600">Log your meals and water</p>
                  </div>
                  <svg className="w-5 h-5 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M9 5l7 7-7 7" /></svg>
                </Link>
              )}
              {shouldMeasure && (
                <Link href="/progress?tab=measurements" className="flex items-center gap-3 bg-purple-50 border border-purple-200 rounded-lg px-4 py-3 hover:bg-purple-100 transition-colors">
                  <span className="text-lg">📏</span>
                  <div className="flex-1">
                    <p className="text-body-sm font-medium text-purple-800">Measurement due this week</p>
                    <p className="text-caption text-purple-600">Log your body weight</p>
                  </div>
                  <svg className="w-5 h-5 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M9 5l7 7-7 7" /></svg>
                </Link>
              )}
            </div>
          )}

          {/* Recent workout summary */}
          {recentSession && (
            <div className="bg-surface rounded-lg px-4 py-3 border border-hairline flex items-center justify-between">
              <div>
                <p className="text-body-sm font-medium">Last workout</p>
                <p className="text-caption text-muted">
                  {new Date(recentSession.startedAt).toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })} — {" "}
                  {recentSession.exercises.length} exercises
                </p>
              </div>
              <div className="text-brand-500">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path d="M5 13l4 4L19 7" />
                </svg>
              </div>
            </div>
          )}

          {/* Quick actions */}
          <div className="grid grid-cols-2 gap-3">
            <Link
              href="/workout"
              className="bg-brand-500 text-white rounded-xl p-4 text-center hover:bg-brand-600 transition-colors"
            >
              <span className="block text-title-md">Start Workout</span>
              <span className="text-body-sm opacity-80">Begin today&apos;s session</span>
            </Link>
            <Link
              href="/progress"
              className="bg-surface border border-hairline rounded-xl p-4 text-center hover:border-brand-300 transition-colors"
            >
              <span className="block text-title-md">Progress</span>
              <span className="text-body-sm text-muted">View your stats</span>
            </Link>
          </div>

          {/* Family leaderboard preview */}
          <div className="bg-canvas rounded-xl border border-hairline shadow-card overflow-hidden">
            <div className="px-4 py-3 border-b border-hairline flex items-center justify-between">
              <h3 className="text-title-sm">Family</h3>
              <span className="text-caption text-muted">{user.family.name}</span>
            </div>
            <div className="divide-y divide-hairline">
              {leaderboard.map((member) => (
                <div key={member.id} className="flex items-center gap-3 px-4 py-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                    member.id === user.id ? "bg-brand-200 text-brand-700" : "bg-surface-strong text-muted"
                  }`}>
                    {member.name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")
                      .toUpperCase()
                      .slice(0, 2)}
                  </div>
                  <span className={`text-body-sm font-medium flex-1 ${
                    member.id === user.id ? "text-brand-700" : ""
                  }`}>
                    {member.name} {member.id === user.id && "(you)"}
                  </span>
                  <span className="text-caption text-muted">
                    {member.sessions} {member.sessions === 1 ? "session" : "sessions"} this week
                  </span>
                </div>
              ))}
            </div>
          </div>

          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/login" });
            }}
            className="text-center pb-4"
          >
            <button type="submit" className="text-body-sm text-muted hover:text-ink">
              Sign out
            </button>
          </form>
        </div>
      </main>
      <BottomNav />
    </>
  );
}
