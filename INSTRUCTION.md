# INSTRUCTION.md — Fitness-Pega Build Plan

This document provides step-by-step instructions for Claude Code to build the Fitness-Pega application. Execute phases in order.

---

## Phase 1: Foundation ✅ (Complete)

- [x] Docker Compose + Next.js + Prisma + SQLite scaffold
- [x] Auth system: Email/password + Google OAuth + Apple OAuth
- [x] Family group CRUD (admin create, invite, manage members)
- [x] Profile switcher UI + activeProfileId cookie
- [x] Tailwind + design tokens
- [x] Build passes clean (`npm run build`, `npm run typecheck`)

Files created:
- `package.json`, `tsconfig.json`, `next.config.js`, `postcss.config.js`, `tailwind.config.ts`
- `Dockerfile` (multi-stage ARM64), `docker-compose.yml`, `.dockerignore`, `.env.example`
- `docker-entrypoint.sh` (Prisma db push before server start)
- `prisma/schema.prisma` (all models, familyId optional on User)
- `prisma/seed.ts` (44 exercises, 5 categories)
- `src/lib/auth.ts` (conditional OAuth providers), `src/lib/prisma.ts`, `src/lib/utils.ts`, `src/lib/active-profile.ts`
- `src/middleware.ts` (route protection)
- `src/app/layout.tsx`, `src/app/globals.css`
- `src/app/page.tsx` (home with family check, TopNav, BottomNav)
- `src/app/login/page.tsx`, `src/app/register/page.tsx`, `src/app/recovery/page.tsx`
- `src/app/family/create/page.tsx`, `src/app/family/join/page.tsx`
- `src/app/settings/page.tsx` (profile, invite code, sign out)
- `src/app/workout/page.tsx`, `src/app/progress/page.tsx`, `src/app/nutrition/page.tsx`, `src/app/plans/page.tsx`
- `src/app/api/auth/[...nextauth]/route.ts`, `src/app/api/auth/register/route.ts`, `src/app/api/auth/recover/route.ts`, `src/app/api/auth/switch-profile/route.ts`
- `src/app/api/family/join/route.ts`, `src/app/api/health/route.ts`
- `src/components/auth/LoginForm.tsx`, `src/components/auth/RegisterForm.tsx`
- `src/components/layout/TopNav.tsx`, `src/components/layout/BottomNav.tsx`, `src/components/layout/ProfileSwitcher.tsx`
- `src/components/ui/Button.tsx`, `src/components/ui/Card.tsx`
- `CLAUDE.md`, `README.md`, `INSTRUCTION.md`, `DESIGN.md`, `docs/ARCHITECTURE.md`

## Phase 1.5: Stabilization ✅ (Complete)

- [x] Recovery key generated server-side via `crypto.randomInt()` (not Math.random)
- [x] Register flow auto-signs-in via `signIn('credentials')` after recovery key shown
- [x] Google and Apple OAuth providers register only when env vars present
- [x] Login page conditionally hides OAuth buttons when not configured
- [x] Recovery page: verify 12-word key → reset password
- [x] Zod validation on register API, family join API, switch-profile API, recovery API
- [x] Docker entrypoint runs `prisma db push` before `node server.js`
- [x] `npm run typecheck` and `npm run build` pass clean
- [x] Profile switching: `activeProfileId` cookie set by switch-profile API, verified same-family
- [x] `src/lib/active-profile.ts` — `getActiveProfileId()` helper
- [x] `docs/ARCHITECTURE.md` — component tree, data flow, API routes, design decisions

---

## Phase 2: Exercise & Workouts

### Tasks to complete:
1. **Seed exercise library** — create `prisma/seed.ts` with 30-50 exercises
   - Categories: Bodyweight, Cardio, Strength, Flexibility, Core
   - Each exercise: name, description, category, difficulty, placeholder image path
   - Include demo GIF placeholders (static images with exercise name overlay)

2. **Exercise API routes**
   - `GET /api/exercises` — list library + family custom exercises
   - `POST /api/exercises` — create custom exercise (family-scoped)
   - `DELETE /api/exercises/[id]` — delete custom exercise

3. **Workout Plan Builder** (admin only)
   - `GET /api/plans` — list family plans
   - `POST /api/plans` — create plan with plan days and exercises
   - `PUT /api/plans/[id]` — update plan
   - `DELETE /api/plans/[id]` — delete plan
   - `/plans` page — plan list view
   - `/plans/[id]` page — plan editor (drag exercise onto days, set sets/reps)

4. **Daily Workout View**
   - `GET /api/workout/today` — resolve plan day via `resolveActiveUser()`
   - `/workout` page — today's workout cards, exercise list
   - `POST /api/workout/sessions` — create WorkoutSession + WorkoutExercise + WorkoutSet (relational)

5. **Built-in Timer (Simple)**
   - `src/components/workout/Timer.tsx` — full-screen overlay
   - `useEffect`-based countdown with `setInterval(1000ms)`
   - `localStorage` persistence — save state every tick, resume on reload
   - `document.visibilitychange` — pause when tab hidden, adjust on return
   - Exercise timer (countdown from target duration)
   - Rest timer between sets (configurable, default 60s)
   - Audio cue (beep) when timer ends
   - Pause/resume/skip controls
   - No Web Worker (Phase 6 optimization)

---

## Phase 3: Tracking & Motivation

### Tasks to complete:
1. **Workout Logging**
   - `POST /api/logs` — submit completed workout
   - `GET /api/logs` — user's workout history (paginated)
   - Streak calculation: check consecutive days with completed workouts
   - Rest days in the plan don't break streaks

2. **Body Measurements**
   - `POST /api/measurements` — log measurement
   - `GET /api/measurements` — user's measurement history
   - `GET /api/measurements/goals` — active goals
   - `/progress/measurements` page — input form + trend charts

3. **Progress Dashboard**
   - `/progress` page — comprehensive dashboard
   - Charts: workout frequency (bar), streak history (line), measurement trends
   - Personal records (most reps, longest workout, etc.)

4. **Family Leaderboard**
   - Weekly points: 10pts per completed workout day, bonus for full week
   - `/leaderboard` page — current week ranking, past weeks

5. **Achievements**
   - `src/lib/achievements.ts` — badge definitions and check logic
   - Badges: 7-day streak, 30-day streak, 50 workouts, 100 workouts, first measurement log, etc.
   - Auto-check on workout completion and measurement log

---

## Phase 4: Nutrition (Reduced Scope)

### Tasks to complete:
1. **Food Logging** (calories, protein, water only)
   - `POST /api/nutrition/log` — log food entry
   - `GET /api/nutrition/log?date=YYYY-MM-DD` — get day's log
   - `/nutrition` page — daily food diary UI
   - Quick-add common foods, custom food entry

2. **Nutrition Dashboard**
   - Daily calorie/protein/water summary
   - Weekly averages

---

## Phase 5: Reminders, Reports & AI

### Tasks to complete:
1. **Push Notifications (PWA)**
   - Service worker registration in `public/service-worker.js`
   - Web Push API subscription management
   - `POST /api/notifications/subscribe` — save push subscription
   - Cron-like daily check for workout reminders (client-side interval)
   - Meal and measurement reminders

2. **Weekly Reports**
   - Server-side cron (or manual trigger) to generate reports
   - `POST /api/reports/generate` — admin/manual trigger
   - Report template: HTML email with stats, charts, leaderboard
   - Send via Resend to all family members

3. **Rule-Based Suggestions**
   - `src/lib/suggestions.ts` — suggestion engine
   - Rules: missed muscle groups, declining frequency, rest day needed
   - Display on dashboard cards

4. **AI Coach (Opt-in)**
   - Settings page: user enters Claude API key
   - `POST /api/ai/suggest` — send context to Claude API, return suggestion
   - Throttled to prevent excessive API calls
   - Cached suggestions (reuse within same day)

---

## Phase 6: Polish & Deployment

### Tasks to complete:
1. **PWA Features**
   - `public/manifest.json` — app name, icons, theme color
   - `public/service-worker.js` — offline caching, push handling
   - Offline support: cache app shell, workout data
   - Install prompt

2. **Dark Mode**
   - `class` strategy on `<html>`
   - Toggle in settings
   - Dark variants for all components

3. **Mobile Responsive**
   - Breakpoints: mobile < 744px, tablet 744-1128px
   - Bottom tab nav on mobile (Home, Workout, Progress, Nutrition, Settings)
   - Touch targets ≥ 48px

4. **Deployment Docs**
   - RPi 5 setup steps in README.md
   - Cloudflare Tunnel configuration
   - Data backup strategy (rsync the SQLite file)

---

## Testing Checklist

- [ ] Register new user → recovery key shown → download key → login
- [ ] Login with email/password
- [ ] Login with Google OAuth
- [ ] Create family group → get invite code
- [ ] Join family group with invite code
- [ ] Profile switcher: switch between family members
- [ ] Admin creates workout plan → assigns to members
- [ ] Member sees today's workout → starts session → timer works
- [ ] Log completed workout → streak updates
- [ ] Log body measurements → chart renders
- [ ] Log food → nutrition dashboard updates
- [ ] Weekly report generated and emailed
- [ ] PWA installs on mobile home screen
- [ ] Push notification received
- [ ] Dark mode toggle works
- [ ] Offline: app loads without network

---

*Last updated: 2026-05-20 — Phase 1.5 complete*
