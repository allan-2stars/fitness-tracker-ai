# Phase 3: Tracking & Motivation — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Inline execution via TaskCreate/TaskUpdate tracking.

**Goal:** Build workout history, body measurements with trend charts, family leaderboard, achievement badges, and a tabbed progress dashboard.

**Architecture:** Server-prepared data via dedicated API routes (measurements, leaderboard, achievements), client Recharts rendering on a tabbed `/progress` page using URL-addressable tabs. Eager achievement awarding after session completion with idempotent unique constraints.

**Tech Stack:** Next.js 14, Prisma/SQLite, Recharts, Zod, TypeScript

---

## File Map

### Create (new files)
| File | Responsibility |
|---|---|
| `src/lib/achievements.ts` | Badge definitions, `awardAchievements()`, `syncAchievementsForUser()` |
| `src/lib/leaderboard.ts` | `getLeaderboard(familyId, period)` — ranking query |
| `src/lib/measurements.ts` | `getTrends(userId, range, bucket)` — aggregation |
| `src/app/api/measurements/route.ts` | GET/POST measurement logs |
| `src/app/api/measurements/trends/route.ts` | GET chart-ready aggregated data |
| `src/app/api/leaderboard/route.ts` | GET family ranking |
| `src/app/api/achievements/route.ts` | GET user badges |
| `src/app/progress/ProgressClient.tsx` | Tabbed progress page client |
| `src/__tests__/achievements.test.ts` | 8 tests |
| `src/__tests__/measurements.test.ts` | 6 tests |
| `src/__tests__/leaderboard.test.ts` | 6 tests |

### Modify (existing files)
| File | Change |
|---|---|
| `src/app/progress/page.tsx` | Add ProgressClient + TopNav/BottomNav |
| `src/app/api/workout/sessions/route.ts` | Pagination params, achievement awarding on POST |
| `src/__tests__/sessions.test.ts` | Add pagination tests |

---

## Implementation Order

### Pass 1: Libraries (no APIs, no UI)
Task 1: `src/lib/achievements.ts`
Task 2: `src/lib/leaderboard.ts`
Task 3: `src/lib/measurements.ts`

### Pass 2: API Routes
Task 4: Update `src/app/api/workout/sessions/route.ts` — pagination + achievement awarding
Task 5: `src/app/api/measurements/route.ts` + `trends/route.ts`
Task 6: `src/app/api/leaderboard/route.ts`
Task 7: `src/app/api/achievements/route.ts`

### Pass 3: UI
Task 8: `src/app/progress/ProgressClient.tsx` — tabbed page
Task 9: Update `src/app/progress/page.tsx` — server wrapper

### Pass 4: Tests
Task 10: `src/__tests__/achievements.test.ts`
Task 11: `src/__tests__/measurements.test.ts`
Task 12: `src/__tests__/leaderboard.test.ts`
Task 13: Update `src/__tests__/sessions.test.ts` — pagination

### Pass 5: Docker & Verification
Task 14: Run all mandatory checks + docker build
