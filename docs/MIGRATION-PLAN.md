# MIGRATION-PLAN.md — Schema Evolution Strategy

## Current Baseline

**Schema version**: v1 (2026-05-20)
**Database**: SQLite via Prisma ORM
**Key models**: Family, User, Exercise, WorkoutPlan, PlanDay, PlanDayExercise, WorkoutSession, WorkoutExercise, WorkoutSet, Streak, Achievement, MeasurementLog, MeasurementGoal, FoodLog, WeeklyReport, NotificationPrefs + NextAuth models

## Principles

1. **Never lose data.** Every migration must be reversible or forward-only with no data deletion.
2. **Backup before migrate.** Always back up the SQLite file before `prisma migrate dev` on production (RPi).
3. **Prefer `prisma db push` for development.** It's faster and doesn't create migration files for each iteration. Switch to `prisma migrate dev` only when cutting a release.
4. **Seed data is idempotent.** `prisma/seed.ts` uses `deleteMany` + `create` for library exercises. Custom exercises (isCustom=true) are never touched by seed.
5. **Schema changes are additive.** Add new models/fields rather than restructuring existing ones. Deprecate old fields rather than deleting them.

## Migration Workflow

### Development (local)
```bash
npx prisma db push          # quick sync, no migration file
npx tsx prisma/seed.ts      # re-seed library data
```

### Release (production / RPi)
```bash
# 1. Backup
cp data/fitness-pega.db data/fitness-pega.db.backup-$(date +%Y%m%d)

# 2. Create migration
npx prisma migrate dev --name <description>

# 3. Deploy (Docker entrypoint handles this)
# docker-entrypoint.sh runs: npx prisma db push
```

### Docker production startup
`docker-entrypoint.sh` always runs `npx prisma db push --skip-generate` before starting the server. This ensures schema is in sync even if migrations weren't tracked.

## Model Stability Tiers

| Tier | Models | Change Policy |
|---|---|---|
| **Stable** | User, Family, Exercise, WorkoutPlan, PlanDay, Streak, Achievement, MeasurementLog | Additive only. Never remove columns. Deprecate by marking optional. |
| **Evolving** | WorkoutSession, WorkoutExercise, WorkoutSet, FoodLog | May restructure within first 3 releases. After v0.3 → stable. |
| **Internal** | Account, Session, VerificationToken | Managed by NextAuth.js. Don't touch. |

## Future Schema Changes (Planned)

### v0.2 (Phase 2 — Workouts)
- WorkoutSession, WorkoutExercise, WorkoutSet are evolving
- May add: `WorkoutSession.mood` (1-5 rating), `WorkoutExercise.rpe` (rate of perceived exertion)
- FoodLog stable as-is (calories, protein, water)

### v0.3 (Phase 3 — Tracking)
- Add indexes on WorkoutSession(userId, startedAt) for streak queries
- Add indexes on MeasurementLog(userId, date) for chart queries
- MeasurementLog and MeasurementGoal → stable

### v0.4+ (Post-launch)
- Add WorkoutSet.weight for PR tracking (already in schema, optional)
- Possible: `Exercise.equipment` field
- Possible: `User.bodyWeight` for bodyweight-exercise volume calculations

## Rollback Policy

- **Never rollback a migration that created tables** — data would be lost
- **Safe rollbacks**: adding optional columns, adding indexes
- **Unsafe**: dropping columns, changing column types, dropping tables
- If a bad migration reaches production: deploy a fix-forward migration, don't roll back

## Backup Strategy for RPi

```bash
# Daily cron job
0 3 * * * cp /app/data/fitness-pega.db /app/data/backups/fitness-pega-$(date +\%Y\%m\%d).db

# Keep last 30 days
0 4 * * * find /app/data/backups -name '*.db' -mtime +30 -delete
```
