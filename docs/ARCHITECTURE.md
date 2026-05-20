# ARCHITECTURE.md — Fitness-Pega

## Architecture Overview

Fitness-Pega is a Next.js 14 PWA with a server-component-first data fetching pattern. All read operations happen in server components via direct Prisma calls. Write operations go through API routes with Zod validation. The app is self-hosted on Raspberry Pi 5 via Docker with SQLite.

---

## Component Tree

```
RootLayout (src/app/layout.tsx)
├── [unauthenticated]
│   ├── LoginPage       — email/password + conditional OAuth
│   ├── RegisterPage    — email/password with server-generated recovery key
│   └── RecoveryPage    — 12-word key verification + password reset
├── [authenticated, no family]
│   ├── FamilyCreatePage — creates family, sets admin role
│   └── FamilyJoinPage   — joins via hex invite code
└── [authenticated, in family]
    ├── TopNav (server) — brand, ProfileSwitcher
    ├── [Page Content]
    │   ├── HomePage       — greeting, streak, today's workout card, family roster
    │   ├── WorkoutPage    — Phase 2 (placeholder)
    │   ├── PlansPage      — Phase 2 (placeholder)
    │   ├── ProgressPage   — Phase 3 (placeholder)
    │   ├── NutritionPage  — Phase 4 (placeholder)
    │   └── SettingsPage   — profile info, invite code, sign out
    └── BottomNav (client) — mobile-only, 5-tab navigation
```

---

## Data Flow

### Pattern A: Server Components → Direct Prisma (reads)

All read-heavy pages use this pattern. Server components authenticate via `auth()`, query Prisma directly, and render HTML.

```
Browser ──GET /──▶ Server Component
                     │
                     ├── auth() → session
                     ├── prisma.user.findUnique(...)
                     └── render JSX → HTML
```

Used by: HomePage, TopNav, SettingsPage

### Pattern B: Client Components → API Routes → Prisma (writes)

Client components fetch API routes. API validates with Zod, interacts with Prisma, returns JSON.

```
Browser ──POST /api/auth/register──▶ API Route
                                       │
                                       ├── Zod parse
                                       ├── bcrypt hash
                                       ├── prisma.user.create(...)
                                       └── Response JSON
```

Used by: LoginForm, RegisterForm, JoinFamilyPage, ProfileSwitcher, RecoveryPage

---

## API Routes

| Route | Method | Auth | Purpose |
|---|---|---|---|
| `/api/health` | GET | No | Health check (Docker HEALTHCHECK) |
| `/api/auth/[...nextauth]` | * | No | NextAuth.js handler |
| `/api/auth/register` | POST | No | Create account, return recovery key |
| `/api/auth/recover` | POST | No | Verify recovery key |
| `/api/auth/recover` | PUT | No | Reset password with recovery key |
| `/api/auth/switch-profile` | POST | Yes | Set active profile cookie |
| `/api/family/join` | POST | Yes | Join family by invite code |

---

## Auth System

### Registration Flow
1. Client POSTs { name, email, password } to `/api/auth/register`
2. Server generates 12-word recovery key using `crypto.randomInt()`
3. Server hashes password and recovery key with bcrypt (12 rounds)
4. Recovery key returned ONCE in response — shown to user, never stored plaintext
5. Client calls `signIn('credentials', { email, password })` to auto-login

### Login Flow
1. Client calls `signIn('credentials')` via NextAuth.js
2. NextAuth `authorize()` queries user, compares bcrypt hash
3. JWT session created with `userId` in token

### Recovery Flow
1. User enters email + 12-word recovery key
2. Server hashes provided key, compares to stored `recoveryKeyHash`
3. If valid, user can set new password
4. New password hash replaces old one

### Profile Switching

Three identities are in play on every request:

| Identity | Source | Meaning |
|---|---|---|
| **Authenticated user** | NextAuth JWT session | The person who logged in |
| **Active profile** | `activeProfileId` cookie | The family member whose data is being viewed/logged (shared device) |
| **Effective user** | `resolveActiveUser()` | The ID used for write operations — active profile if valid, else auth user |

**Validation rules** (enforced by `src/lib/active-profile.ts`):
1. If `activeProfileId` cookie is set, the target user MUST belong to the same family as the authenticated user
2. If cookie is invalid or missing, the authenticated user is used directly
3. If authenticated user has no family, all writes are rejected
4. Admin-only operations additionally check `authRole === "ADMIN"`

**Write API pattern** (every Phase 2+ write endpoint follows this):
```typescript
export async function POST(req: Request) {
  const resolved = await resolveActiveUser(); // validates session + family + profile cookie
  // Use resolved.effectiveUserId for all database writes
  // Use resolved.familyId for family-scoped queries
}
```

### OAuth Providers
- Google and Apple OAuth registered ONLY when both ID + secret env vars are set
- Login page conditionally renders OAuth buttons
- NextAuth `PrismaAdapter` links OAuth accounts to user records

---

## Database

SQLite via Prisma ORM. **WAL mode + NORMAL synchronous + 5s busy timeout** enabled at startup for concurrent family writes.

### Workout Logging Schema (Relational)

```
WorkoutSession (one per workout)
  ├── userId, planDayId?, startedAt, completedAt, notes
  └── WorkoutExercise[] (one per exercise in session)
        ├── exerciseId, sortOrder, notes
        └── WorkoutSet[] (one per set)
              ├── setNumber, reps?, weight?, durationSec?, completed
```

This enables:
- **Streaks**: `SELECT COUNT(DISTINCT date(startedAt)) FROM WorkoutSession WHERE userId = ?`
- **Charts**: daily/weekly session count, exercise frequency, volume over time
- **Leaderboards**: sessions completed per family member per week
- **PR tracking**: `MAX(reps)` or `MAX(weight)` per exercise per user
- **AI context**: structured workout history feedable to Claude API

### Nutrition (Reduced Scope — Phase 3/4)

FoodLog: calories, protein (g), water intake (ml). No meal planning.

### Key Schema Decisions
- `familyId` is optional on User — users register before joining a family
- Family invite code: 12-char hex (generated via `crypto.randomBytes(6).toString("hex")`)
- Recovery key: 12-word mnemonic, stored as bcrypt hash
- Exercise library: 44 exercises in seed, 5 categories (BODYWEIGHT | CARDIO | STRENGTH | FLEXIBILITY | CORE)
- Indexes on `FoodLog(userId, date)` for nutrition queries
- Future indexes on `WorkoutSession(userId, startedAt)` planned for Phase 3

---

## State Management (Client)

No external state library. Three strategies:

1. **Server Components** for all read data (no client state needed)
2. **Active Profile Cookie** for shared-device profile switching
3. **NextAuth session** via `useSession()` / `auth()` for current authenticated user

Future Phases 2-4 will introduce:
- React Context for `FamilyContext` (member list, active profile)
- URL state (`useSearchParams`) for date filters on progress/nutrition pages

---

## Docker

Multi-stage build:

1. **deps**: `npm ci` with Alpine build tools
2. **builder**: Prisma generate + `next build` (standalone output)
3. **runner**: Minimal Alpine with standalone server + entrypoint

Entrypoint (`docker-entrypoint.sh`):

1. `npx prisma@5.22.0 db push --skip-generate` — syncs schema before start
2. `exec node server.js` — starts Next.js

### Prisma CLI in Production

Next.js standalone output does not include the Prisma CLI (it only bundles imported packages). The entrypoint uses a pinned `npx prisma@5.22.0` to ensure the correct version is used. The first cold start downloads the CLI (~80MB, ~30s on RPi 5) and caches it in `~/.npm/_npx/` for subsequent starts.

**Version alignment**: The pinned version in `docker-entrypoint.sh` must match the `prisma` version in `package.json`. When upgrading Prisma, update both.

**Healthcheck**: Targets `http://127.0.0.1:3000/api/health` while the app binds to `0.0.0.0:3000` (via `HOSTNAME=0.0.0.0`). The runner stage includes `openssl` and `libc6-compat` for Prisma engine compatibility on Alpine.

Data volume: `/app/data` mounted from host (SQLite file)

---

## Design Decisions Log

| Decision | When | Rationale |
|---|---|---|
| SQLite over PostgreSQL | Phase 1 | Zero-setup on RPi, WAL mode handles family-scale concurrency |
| JWT session over DB session | Phase 1 | Faster on SQLite, no session table queries |
| bcryptjs over bcrypt | Phase 1 | Pure JS, no native build deps, works on ARM64 |
| Zod validation on API boundary only | Phase 1 | Internal code trusts itself, only validate external input |
| Conditional OAuth providers | Phase 1.5 | Don't crash on missing env vars in development |
| activeProfileId cookie | Phase 1.5 | Foundation for shared-device logging in Phase 2 |
| resolveActiveUser() guard | Phase 1.5 | Every write API validates family membership + profile cookie |
| Relational workout schema | Phase 1.5 | WorkoutSession → WorkoutExercise → WorkoutSet; enables streaks/charts/PRs/AI |
| SQLite WAL + busy timeout | Phase 1.5 | Concurrent family writes; 5s busy timeout prevents "database locked" |
| No Web Worker timer (yet) | Phase 1.5 | Simple setInterval + localStorage + visibilitychange; Worker is Phase 6 |
| Nutrition: calories/protein/water only | Phase 1.5 | Reduced scope; no meal planning, no carb/fat tracking initially |
| Standalone Next.js output | Phase 1 | Smaller Docker image, no node_modules in production |

---

## Phase 2 Architecture (Approved)

### Exercise & Workouts
- **Exercise library API**: `GET /api/exercises` (library + family custom), `POST /api/exercises` (admin creates custom)
- **Plan builder**: Admin-only pages, `POST/GET/PUT/DELETE /api/plans`
- **Daily workout**: `GET /api/workout/today` resolves plan day → exercise list
- **Workout logging**: `POST /api/workout/sessions` creates WorkoutSession + WorkoutExercise + WorkoutSet in one transaction
- All write APIs call `resolveActiveUser()` from `src/lib/active-profile.ts`

### Timer (Phase 2 — Simple)
- `useEffect`-based countdown with `setInterval(1000ms)`
- `localStorage` persistence: save session state on every tick → resume on page reload
- `document.visibilitychange` handler: pause timer when tab hidden, adjust elapsed time on return
- No Web Worker (Phase 6 optimization after real-world testing)
- Full-screen overlay component `src/components/workout/Timer.tsx`

### Nutrition (Phase 3/4 — Reduced)
- Calories, protein (g), water intake (ml) only
- No meal planning, no carb/fat tracking initially
- Simple FoodLog entry: date, meal type, name, calories, protein, water
